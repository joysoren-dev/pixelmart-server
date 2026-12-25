import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { BecomeSellerInput, UpdateProfileInput } from "./users.types";

const getUsersCollection = () => getDB().collection("user");
const getProductsCollection = () => getDB().collection("products");

const buildUserFilter = (userId: string): Record<string, unknown> => {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return { _id: null };

  if (ObjectId.isValid(cleanId)) {
    return {
      $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }, { id: cleanId }],
    };
  }

  return {
    $or: [{ _id: cleanId }, { id: cleanId }],
  };
};

export const getCurrentUser = async (userId: string, email?: string) => {
  const byId = await getUsersCollection().findOne(buildUserFilter(userId));
  if (byId) return byId;

  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!cleanEmail) return null;

  return getUsersCollection().findOne({
    email: {
      $regex: `^${cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      $options: "i",
    },
  });
};

export const updateCurrentUser = async (
  userId: string,
  input: UpdateProfileInput,
) => {
  const updateFields: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateFields.name = input.name.trim();
  if (input.image !== undefined) updateFields.image = input.image.trim();
  if (input.phone !== undefined) updateFields.phone = input.phone.trim();
  if (input.bio !== undefined) updateFields.bio = input.bio.trim();

  return getUsersCollection().findOneAndUpdate(
    buildUserFilter(userId),
    { $set: updateFields },
    { returnDocument: "after" },
  );
};

export const submitSellerApplication = async (
  userId: string,
  input: BecomeSellerInput,
) => {
  const application = {
    storeName: input.storeName.trim(),
    storeDescription: input.storeDescription.trim(),
    portfolioUrl: input.portfolioUrl?.trim() || "",
    status: "pending" as const,
    appliedAt: new Date(),
  };

  return getUsersCollection().findOneAndUpdate(
    buildUserFilter(userId),
    { $set: { sellerApplication: application, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
};

export const toggleWishlist = async (
  userId: string,
  productId: string,
  userEmail?: string,
) => {
  const cleanProductId = String(productId || "").trim();
  if (!ObjectId.isValid(cleanProductId)) return null;

  const user = await getCurrentUser(userId, userEmail);
  if (!user) return null;

  const productObjectId = new ObjectId(cleanProductId);
  const existingProduct = await getProductsCollection().findOne(
    { _id: productObjectId },
    { projection: { _id: 1 } },
  );
  if (!existingProduct) return null;

  const currentWishlist: string[] = Array.isArray(user.wishlist)
    ? user.wishlist.map((id: unknown) => String(id))
    : [];

  const exists = currentWishlist.includes(cleanProductId);
  const userFilter = {
    _id: user._id,
  } as Record<string, unknown>;

  const updated = await getUsersCollection().findOneAndUpdate(
    userFilter,
    exists
      ? ({
          $pull: { wishlist: { $in: [cleanProductId, productObjectId] } },
          $set: { updatedAt: new Date() },
        } as Record<string, unknown>)
      : ({
          $addToSet: { wishlist: cleanProductId },
          $set: { updatedAt: new Date() },
        } as Record<string, unknown>),
    { returnDocument: "after" },
  );

  const nextWishlist = Array.isArray(updated?.wishlist)
    ? updated.wishlist.map((id: unknown) => String(id))
    : [];

  return {
    wishlisted: !exists,
    wishlist: nextWishlist,
  };
};

export const getWishlistProducts = async (
  userId: string,
  userEmail?: string,
) => {
  const user = await getCurrentUser(userId, userEmail);
  const ids: string[] = Array.isArray(user?.wishlist)
    ? user.wishlist.map((id: unknown) => String(id))
    : [];

  const objectIds = Array.from(
    new Set(ids.filter((id) => ObjectId.isValid(id))),
  ).map((id) => new ObjectId(id));

  if (objectIds.length === 0) return [];

  return getProductsCollection()
    .find({ _id: { $in: objectIds } })
    .toArray();
};

export const submitSellerVerification = async (
  userId: string,
  details: string,
) => {
  return getUsersCollection().findOneAndUpdate(
    buildUserFilter(userId),
    {
      $set: {
        sellerVerification: {
          status: "pending",
          details: details.trim(),
          submittedAt: new Date(),
        },
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
};

export const getFeaturedCreators = async () => {
  return getUsersCollection()
    .aggregate([
      { $match: { role: "seller", status: { $ne: "blocked" } } },
      {
        $lookup: {
          from: "products",
          let: { sellerIdStr: { $toString: "$_id" } },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$createdBy", "$$sellerIdStr"] },
                    { $eq: ["$status", "approved"] },
                  ],
                },
              },
            },
          ],
          as: "approvedProducts",
        },
      },
      {
        $project: {
          name: 1,
          image: 1,
          bio: 1,
          sellerApplication: 1,
          sellerVerification: 1,
          publishedCount: { $size: "$approvedProducts" },
        },
      },
      { $sort: { publishedCount: -1 } },
      { $limit: 6 },
    ])
    .toArray();
};
