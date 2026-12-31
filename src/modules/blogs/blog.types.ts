import type { ObjectId } from "mongodb";

export type BlogStatus = "draft" | "published";

export interface RelatedProductSummary {
  _id: ObjectId | string;
  title?: string;
  name?: string;
  slug?: string;
  thumbnail?: string;
  imageUrl?: string;
  discountPrice?: number;
  price?: number;
  affiliateUrl?: string;
  categoryName?: string;
}

export interface IBlogPost {
  _id?: ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  content: string;
  status: BlogStatus;
  relatedProductId: ObjectId | null;
  relatedProduct?: RelatedProductSummary | null;
  category: string;
  tags: string[];
  ctaLabel: string;
  ctaUrl: string;
  seoTitle: string;
  seoDescription: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBlogInput {
  title?: string;
  slug?: string;
  excerpt?: string;
  coverImage?: string;
  content?: string;
  body?: string;
  status?: BlogStatus | string;
  relatedProductId?: string | null;
  category?: string;
  tags?: string[] | string;
  ctaLabel?: string;
  ctaUrl?: string;
  seoTitle?: string;
  metaTitle?: string;
  seoDescription?: string;
  metaDescription?: string;
}

export type UpdateBlogInput = Partial<CreateBlogInput>;
