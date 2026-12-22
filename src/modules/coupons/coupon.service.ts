import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { Coupon, DiscountType } from "./coupon.types";

const getCouponsCollection = () => getDB().collection<Coupon>("coupons");

export const listCoupons = async () => {
  return getCouponsCollection().find({}).sort({ createdAt: -1 }).toArray();
};

export const createCoupon = async (input: {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  expiresAt?: string;
}) => {
  const code = input.code.trim().toUpperCase();
  const existing = await getCouponsCollection().findOne({ code });
  if (existing) {
    const err = new Error("Coupon code already exists") as Error & {
      statusCode?: number;
    };
    err.statusCode = 409;
    throw err;
  }

  const doc: Omit<Coupon, "_id"> = {
    code,
    discountType: input.discountType,
    discountValue: input.discountValue,
    isActive: true,
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
    createdAt: new Date(),
  };

  const result = await getCouponsCollection().insertOne(doc as Coupon);
  return { _id: result.insertedId, ...doc };
};

export const validateCoupon = async (codeInput: string, subtotal: number) => {
  const code = codeInput.trim().toUpperCase();
  const coupon = await getCouponsCollection().findOne({ code, isActive: true });

  if (!coupon) {
    const err = new Error("Invalid or inactive coupon") as Error & {
      statusCode?: number;
    };
    err.statusCode = 404;
    throw err;
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    const err = new Error("Coupon has expired") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const discountAmount =
    coupon.discountType === "percentage"
      ? Number(((safeSubtotal * coupon.discountValue) / 100).toFixed(2))
      : Number(coupon.discountValue);

  const clampedDiscount = Math.min(safeSubtotal, Math.max(0, discountAmount));
  const finalAmount = Number(
    Math.max(0, safeSubtotal - clampedDiscount).toFixed(2),
  );

  return {
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount: clampedDiscount,
    finalAmount,
  };
};

export const deleteCoupon = async (id: string) => {
  if (!ObjectId.isValid(id)) return false;
  const result = await getCouponsCollection().deleteOne({
    _id: new ObjectId(id) as unknown as string,
  });
  return result.deletedCount > 0;
};
