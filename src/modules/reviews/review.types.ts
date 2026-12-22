export interface Review {
  _id?: string;
  productId: string;
  buyerId: string;
  rating: number;
  comment: string;
  isRemovedByAdmin: boolean;
  moderationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateReviewInput {
  productId: string;
  rating: number;
  comment: string;
}

export interface UpdateReviewInput {
  rating?: number;
  comment?: string;
}
