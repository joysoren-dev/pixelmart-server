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
    { _id: new ObjectId(productId) },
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
  const reviews = await getReviewsCollection()
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();

  const productIds = Array.from(
    new Set(
      reviews
        .map((r) => String(r.productId || ""))
        .filter((id) => ObjectId.isValid(id)),
    ),
  ).map((id) => new ObjectId(id));

  if (productIds.length === 0) return reviews;

  const products = await getProductsCollection()
    .find({ _id: { $in: productIds } })
    .project({ name: 1, title: 1 })
    .toArray();

  const nameMap = new Map<string, string>();
  for (const p of products) {
    const raw = p as unknown as Record<string, unknown>;
    nameMap.set(
      String(p._id),
      String(raw.name || raw.title || "Digital Asset"),
    );
  }

  return reviews.map((r) => ({
    ...r,
    productName: nameMap.get(String(r.productId)) || "Digital Asset",
  }));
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
  const cleanProductId = String(input.productId || "").trim();
  if (!ObjectId.isValid(cleanProductId)) {
    const err = new Error("Invalid productId") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const product = await getProductsCollection().findOne({
    _id: new ObjectId(cleanProductId),
  });
  if (!product) {
    const err = new Error("Product not found") as Error & {
      statusCode?: number;
    };
    err.statusCode = 404;
    throw err;
  }

  const productRaw = product as unknown as Record<string, unknown>;
  const ownerId = String(productRaw.sellerId || productRaw.createdBy || "");
  if (ownerId === buyerId) {
    const err = new Error("Cannot review your own product") as Error & {
      statusCode?: number;
    };
    err.statusCode = 403;
    throw err;
  }

  const purchased = await getOrdersCollection().findOne({
    buyerId,
    $or: [{ orderStatus: "completed" }, { paymentStatus: "paid" }],
    "items.productId": { $in: [cleanProductId, new ObjectId(cleanProductId)] },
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
    productId: cleanProductId,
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
    productId: cleanProductId,
    buyerId,
    rating: input.rating,
    comment: input.comment.trim(),
    isRemovedByAdmin: false,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getReviewsCollection().insertOne(doc as Review);
  await recalculateProductRating(cleanProductId);
  return {
    _id: result.insertedId,
    ...doc,
    productName: String(productRaw.name || productRaw.title || "Digital Asset"),
  };
};

export const updateReview = async (
  id: string,
  buyerId: string,
  input: UpdateReviewInput,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getReviewsCollection().findOne({
    _id: new ObjectId(id) as unknown as Review["_id"],
  });
  if (!existing) return { status: "not_found" as const };
  if (existing.buyerId !== buyerId) return { status: "forbidden" as const };
  if (existing.isRemovedByAdmin) return { status: "removed" as const };

  const updateFields: Partial<Review> & { updatedAt: Date } = {
    updatedAt: new Date(),
  };
  if (input.rating !== undefined) updateFields.rating = input.rating;
  if (input.comment !== undefined) updateFields.comment = input.comment.trim();

  const updated = await getReviewsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as Review["_id"] },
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
    _id: new ObjectId(id) as unknown as Review["_id"],
  });
  if (!existing) return { status: "not_found" as const };
  if (role !== "admin" && existing.buyerId !== buyerId)
    return { status: "forbidden" as const };

  await getReviewsCollection().deleteOne({
    _id: new ObjectId(id) as unknown as Review["_id"],
  });
  await recalculateProductRating(existing.productId);
  return { status: "ok" as const };
};
