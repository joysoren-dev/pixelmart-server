import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { getStripe, clientUrl } from "../../config/stripe";
import { Order, OrderItem } from "../orders/order.types";
import { CreateCheckoutInput } from "./payment.types";

const COMMISSION_RATE = 0.1;

export const createCheckoutSession = async (
  buyerId: string,
  input: CreateCheckoutInput,
) => {
  const db = getDB();
  const productsCol = db.collection("products");
  const couponsCol = db.collection("coupons");
  const ordersCol = db.collection<Order>("orders");
  const paymentsCol = db.collection("payments");

  const productIds = input.items
    .map((i) => i.productId)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  if (productIds.length === 0) {
    const err = new Error("Valid cart items are required") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const products = await productsCol
    .find({ _id: { $in: productIds }, status: "approved" })
    .toArray();

  if (products.length !== productIds.length) {
    const err = new Error("One or more products are unavailable") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const items: OrderItem[] = products.map((p) => {
    const unitPrice =
      typeof p.discountPrice === "number" &&
      p.discountPrice > 0 &&
      p.discountPrice < p.price
        ? p.discountPrice
        : Number(p.price);
    const grossSale = Number(unitPrice.toFixed(2));
    const commission = Number((grossSale * COMMISSION_RATE).toFixed(2));
    const netEarnings = Number((grossSale - commission).toFixed(2));

    return {
      productId: String(p._id),
      sellerId: String(p.sellerId || p.createdBy || ""),
      title: String(p.title || p.name || "Digital Product"),
      price: Number(p.price),
      discountPrice: p.discountPrice,
      grossSale,
      commission,
      netEarnings,
    };
  });

  const subtotal = Number(
    items.reduce((sum, i) => sum + i.grossSale, 0).toFixed(2),
  );
  let discountAmount = 0;
  let appliedCoupon: Order["appliedCoupon"] | undefined;

  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const coupon = await couponsCol.findOne({ code, isActive: true });
    if (coupon) {
      discountAmount =
        coupon.discountType === "percentage"
          ? Number(((subtotal * Number(coupon.discountValue)) / 100).toFixed(2))
          : Number(coupon.discountValue);
      discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
      appliedCoupon = {
        code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        discountAmount,
      };
    }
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
    payment_method_types: ["card"],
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

  const db = getDB();
  const ordersCol = db.collection<Order>("orders");
  const paymentsCol = db.collection("payments");
  const productsCol = db.collection("products");

  const order = await ordersCol.findOne({
    _id: new ObjectId(orderId) as unknown as string,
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
      { _id: new ObjectId(orderId) as unknown as string },
      { $set: { orderStatus: "completed", updatedAt: now } },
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

    for (const item of order.items) {
      if (ObjectId.isValid(item.productId)) {
        await productsCol.updateOne(
          { _id: new ObjectId(item.productId) as unknown as string },
          { $inc: { totalSales: 1 } },
        );
      }
    }
  }

  return { paid: true, orderId };
};
