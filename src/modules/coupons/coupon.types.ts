export type DiscountType = "percentage" | "fixed";

export interface Coupon {
  _id?: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  expiresAt?: Date;
  createdAt: Date;
}
