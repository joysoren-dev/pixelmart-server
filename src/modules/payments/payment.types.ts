export interface CheckoutItemInput {
  productId: string;
  quantity?: number;
}

export interface CreateCheckoutInput {
  items: CheckoutItemInput[];
  couponCode?: string;
}
