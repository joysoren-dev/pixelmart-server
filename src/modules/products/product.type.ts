export type ProductStatus = "pending" | "approved" | "rejected" | "archived";

export interface Product {
  _id?: string;
  sellerId: string;
  categoryId?: string;
  title: string;
  slug: string;
  shortDescription?: string;
  description: string;
  price: number;
  discountPrice?: number;
  stock: number;
  category: string;
  fileType?: string;
  tags?: string[];
  imageUrl?: string;
  downloadUrl?: string;
  status: ProductStatus;
  rejectionReason?: string;
  totalSales: number;
  averageRating: number;
  reviewCount: number;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductInput {
  title: string;
  shortDescription?: string;
  description: string;
  price: number;
  discountPrice?: number;
  stock: number;
  category: string;
  categoryId?: string;
  fileType?: string;
  tags?: string[];
  imageUrl?: string;
  downloadUrl?: string;
}

export interface UpdateProductInput {
  title?: string;
  shortDescription?: string;
  description?: string;
  price?: number;
  discountPrice?: number;
  stock?: number;
  category?: string;
  categoryId?: string;
  fileType?: string;
  tags?: string[];
  imageUrl?: string;
  downloadUrl?: string;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  fileType?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "popular" | "rating";
  page?: number;
  limit?: number;
}
