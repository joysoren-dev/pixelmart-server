import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { getStripe, clientUrl } from "../../config/stripe";
import { Order, OrderItem } from "../orders/order.types";
import { CreateCheckoutInput } from "./payment.types";

const COMMISSION_RATE = 0.1;

function toNum(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export const createCheckoutSession = async (
  buyerId: string,
  input: CreateCheckoutInput,
) => {
  const db = getDB();
  const productsCol = db.collection("products");
  const couponsCol = db.collection("coupons");
  const ordersCol = db.collection<Order>("orders");
  const paymentsCol = db.collection("payments");

  const normalizedInputs = input.items
    .map((i) => ({
      productId: String(i.productId || "").trim(),
      quantity: Math.max(1, Math.min(20, Math.floor(toNum(i.quantity, 1)))),
    }))
    .filter((i) => ObjectId.isValid(i.productId));

  if (normalizedInputs.length === 0) {
    const err = new Error("Valid cart items are required") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const uniqueIds = Array.from(
    new Set(normalizedInputs.map((i) => i.productId)),
  ).map((id) => new ObjectId(id));

  const products = await productsCol
    .find({ _id: { $in: uniqueIds }, status: "approved" })
    .toArray();

  if (products.length !== uniqueIds.length) {
    const err = new Error("One or more products are unavailable") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const items: OrderItem[] = normalizedInputs.map((reqItem) => {
    const p = productMap.get(reqItem.productId)!;
    const raw = p as unknown as Record<string, unknown>;
    const regularPrice = toNum(raw.price ?? raw.regularPrice, 0);
    const discountRaw = raw.discountPrice ?? raw.salePrice;
    const discountPrice =
      discountRaw !== undefined && discountRaw !== null && discountRaw !== ""
        ? toNum(discountRaw, 0)
        : undefined;

    const unitPrice =
      typeof discountPrice === "number" &&
      discountPrice > 0 &&
      discountPrice < regularPrice
        ? discountPrice
        : regularPrice;

    const grossSale = Number((unitPrice * reqItem.quantity).toFixed(2));
    const commission = Number((grossSale * COMMISSION_RATE).toFixed(2));
    const netEarnings = Number((grossSale - commission).toFixed(2));

    return {
      productId: String(p._id),
      sellerId: String(raw.sellerId || raw.createdBy || ""),
      title: String(raw.title || raw.name || "Digital Product"),
      price: regularPrice,
      discountPrice,
      grossSale,
      commission,
      netEarnings,
    };
  });

  const subtotal = Number(
    items.reduce((sum, i) => sum + toNum(i.grossSale, 0), 0).toFixed(2),
  );
  let discountAmount = 0;
  let appliedCoupon: Order["appliedCoupon"] | undefined;

  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const coupon = await couponsCol.findOne({ code, isActive: true });

    if (!coupon) {
      const err = new Error("Invalid or inactive coupon code") as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }

    const expiresAt = coupon.expiresAt ? new Date(coupon.expiresAt) : null;
    if (
      expiresAt &&
      !Number.isNaN(expiresAt.getTime()) &&
      expiresAt < new Date()
    ) {
      const err = new Error("Coupon has expired") as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }

    const usageLimit =
      typeof coupon.usageLimit === "number" ? coupon.usageLimit : null;
    const usedCount = toNum(coupon.usedCount, 0);
    if (usageLimit !== null && usedCount >= usageLimit) {
      const err = new Error("Coupon usage limit reached") as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }

    discountAmount =
      coupon.discountType === "percentage"
        ? Number(((subtotal * toNum(coupon.discountValue, 0)) / 100).toFixed(2))
        : toNum(coupon.discountValue, 0);

    discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
    appliedCoupon = {
      code,
      discountType: coupon.discountType === "fixed" ? "fixed" : "percentage",
      discountValue: toNum(coupon.discountValue, 0),
      discountAmount,
    };
  }

  const finalAmount = Number(
    Math.max(0.5, subtotal - discountAmount).toFixed(2),
  );
  const now = new Date();

  const orderDoc: Omit<Order, "_id"> = {
    buyerId,
    items,
    subtotal,
    discountAmount,
    finalAmount,
    orderStatus: "pending",
    appliedCoupon,
    createdAt: now,
    updatedAt: now,
  };

  const orderResult = await ordersCol.insertOne(orderDoc as Order);
  const orderId = String(orderResult.insertedId);

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `PixelMart Order #${orderId.slice(-6).toUpperCase()}`,
            description: items
              .map((i) => i.title)
              .join(", ")
              .slice(0, 200),
          },
          unit_amount: Math.round(finalAmount * 100),
        },
        quantity: 1,
      },
    ],
    metadata: { orderId, buyerId },
    success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/payment/cancelled?orderId=${orderId}`,
  });

  await paymentsCol.insertOne({
    orderId,
    buyerId,
    transactionId: session.id,
    gateway: "stripe",
    amount: finalAmount,
    currency: "usd",
    paymentStatus: "pending",
    createdAt: now,
    gatewayDetails: { checkoutUrl: session.url },
  });

  return {
    orderId,
    sessionId: session.id,
    url: session.url,
  };
};

export const verifyCheckoutSession = async (
  sessionId: string,
  buyerId: string,
) => {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== "paid") {
    return { paid: false, status: session.payment_status };
  }

  const orderId = session.metadata?.orderId;
  if (!orderId || !ObjectId.isValid(orderId)) {
    const err = new Error(
      "Invalid order metadata in Stripe session",
    ) as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  if (session.metadata?.buyerId && session.metadata.buyerId !== buyerId) {
    const err = new Error(
      "Forbidden: session does not belong to user",
    ) as Error & {
      statusCode?: number;
    };
    err.statusCode = 403;
    throw err;
  }

  const db = getDB();
  const ordersCol = db.collection<Order>("orders");
  const paymentsCol = db.collection("payments");
  const productsCol = db.collection("products");
  const couponsCol = db.collection("coupons");

  const order = await ordersCol.findOne({
    _id: new ObjectId(orderId) as unknown as Order["_id"],
    buyerId,
  });

  if (!order) {
    const err = new Error("Order not found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (order.orderStatus !== "completed") {
    const now = new Date();
    await ordersCol.updateOne(
      { _id: new ObjectId(orderId) as unknown as Order["_id"] },
      {
        $set: {
          orderStatus: "completed",
          paymentStatus: "paid",
          updatedAt: now,
        } as Partial<Order>,
      },
    );

    await paymentsCol.updateOne(
      { transactionId: session.id },
      {
        $set: {
          paymentStatus: "paid",
          validatedAt: now,
          gatewayDetails: {
            paymentIntent: session.payment_intent,
            customerEmail: session.customer_details?.email,
          },
        },
      },
    );

    if (order.appliedCoupon?.code) {
      await couponsCol.updateOne(
        { code: order.appliedCoupon.code },
        { $inc: { usedCount: 1 } },
      );
    }

    const orderItems = Array.isArray(order.items) ? order.items : [];
    for (const item of orderItems) {
      if (ObjectId.isValid(item.productId)) {
        await productsCol.updateOne(
          { _id: new ObjectId(item.productId) },
          { $inc: { totalSales: 1 } },
        );
      }
    }
  }

  return { paid: true, orderId };
};
