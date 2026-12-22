export type OrderStatus = "pending" | "completed" | "cancelled";

export interface OrderItem {
  productId: string;
  sellerId: string;
  title: string;
  price: number;
  discountPrice?: number;
  grossSale: number;
  commission: number;
  netEarnings: number;
}

export interface AppliedCoupon {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  discountAmount: number;
}

export interface Order {
  _id?: string;
  buyerId: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  finalAmount: number;
  orderStatus: OrderStatus;
  appliedCoupon?: AppliedCoupon;
  createdAt: Date;
  updatedAt: Date;
}
