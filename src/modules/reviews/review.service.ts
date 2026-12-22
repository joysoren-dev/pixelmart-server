import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { CreateReviewInput, Review, UpdateReviewInput } from "./review.types";

const getReviewsCollection = () => getDB().collection<Review>("reviews");
const getOrdersCollection = () => getDB().collection("orders");
const getProductsCollection = () => getDB().collection("products");

const recalculateProductRating = async (productId: string) => {
  if (!ObjectId.isValid(productId)) return;

  const reviews = await getReviewsCollection()
    .find({ productId, isRemovedByAdmin: { $ne: true } })
    .toArray();

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviewCount
          ).toFixed(2),
        )
      : 0;

  await getProductsCollection().updateOne(
    { _id: new ObjectId(productId) as unknown as string },
    { $set: { averageRating, reviewCount, updatedAt: new Date() } },
  );
};

export const getHomeReviews = async () => {
  return getReviewsCollection()
    .find({ isRemovedByAdmin: { $ne: true } })
    .sort({ rating: -1, createdAt: -1 })
    .limit(6)
    .toArray();
};

export const getProductReviews = async (productId: string) => {
  return getReviewsCollection()
    .find({ productId, isRemovedByAdmin: { $ne: true } })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getBuyerReviews = async (buyerId: string) => {
  return getReviewsCollection()
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getSellerProductReviews = async (sellerId: string) => {
  const products = await getProductsCollection()
    .find({ $or: [{ sellerId }, { createdBy: sellerId }] })
    .project({ _id: 1 })
    .toArray();

  const productIds = products.map((p) => String(p._id));
  if (productIds.length === 0) return [];

  return getReviewsCollection()
    .find({ productId: { $in: productIds }, isRemovedByAdmin: { $ne: true } })
    .sort({ createdAt: -1 })
    .toArray();
};

export const createReview = async (
  buyerId: string,
  input: CreateReviewInput,
) => {
  if (!ObjectId.isValid(input.productId)) {
    const err = new Error("Invalid productId") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const product = await getProductsCollection().findOne({
    _id: new ObjectId(input.productId) as unknown as string,
  });
  if (!product) {
    const err = new Error("Product not found") as Error & {
      statusCode?: number;
    };
    err.statusCode = 404;
    throw err;
  }

  const ownerId = String(product.sellerId || product.createdBy || "");
  if (ownerId === buyerId) {
    const err = new Error("Cannot review your own product") as Error & {
      statusCode?: number;
    };
    err.statusCode = 403;
    throw err;
  }

  const purchased = await getOrdersCollection().findOne({
    buyerId,
    orderStatus: "completed",
    "items.productId": input.productId,
  });
  if (!purchased) {
    const err = new Error(
      "Only verified buyers can review this product",
    ) as Error & {
      statusCode?: number;
    };
    err.statusCode = 403;
    throw err;
  }

  const duplicate = await getReviewsCollection().findOne({
    productId: input.productId,
    buyerId,
  });
  if (duplicate) {
    const err = new Error("You have already reviewed this product") as Error & {
      statusCode?: number;
    };
    err.statusCode = 409;
    throw err;
  }

  const now = new Date();
  const doc: Omit<Review, "_id"> = {
    productId: input.productId,
    buyerId,
    rating: input.rating,
    comment: input.comment.trim(),
    isRemovedByAdmin: false,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getReviewsCollection().insertOne(doc as Review);
  await recalculateProductRating(input.productId);
  return { _id: result.insertedId, ...doc };
};

export const updateReview = async (
  id: string,
  buyerId: string,
  input: UpdateReviewInput,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getReviewsCollection().findOne({
    _id: new ObjectId(id) as unknown as string,
  });
  if (!existing) return { status: "not_found" as const };
  if (existing.buyerId !== buyerId) return { status: "forbidden" as const };

  const updateFields: Partial<Review> & { updatedAt: Date } = {
    updatedAt: new Date(),
  };
  if (input.rating !== undefined) updateFields.rating = input.rating;
  if (input.comment !== undefined) updateFields.comment = input.comment.trim();

  const updated = await getReviewsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as string },
    { $set: updateFields },
    { returnDocument: "after" },
  );

  await recalculateProductRating(existing.productId);
  return { status: "ok" as const, data: updated };
};

export const deleteReview = async (
  id: string,
  buyerId: string,
  role: string,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getReviewsCollection().findOne({
    _id: new ObjectId(id) as unknown as string,
  });
  if (!existing) return { status: "not_found" as const };
  if (role !== "admin" && existing.buyerId !== buyerId)
    return { status: "forbidden" as const };

  await getReviewsCollection().deleteOne({
    _id: new ObjectId(id) as unknown as string,
  });
  await recalculateProductRating(existing.productId);
  return { status: "ok" as const };
};
