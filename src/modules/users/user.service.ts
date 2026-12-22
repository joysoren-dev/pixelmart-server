import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { BecomeSellerInput, UpdateProfileInput } from "./users.types";

const getUsersCollection = () => getDB().collection("users");
const getProductsCollection = () => getDB().collection("products");

const buildUserFilter = (userId: string) =>
  ObjectId.isValid(userId)
    ? ({ $or: [{ _id: new ObjectId(userId) }, { id: userId }] } as Record<
        string,
        unknown
      >)
    : ({ id: userId } as Record<string, unknown>);

export const getCurrentUser = async (userId: string) => {
  return getUsersCollection().findOne(buildUserFilter(userId));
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

export const toggleWishlist = async (userId: string, productId: string) => {
  if (!ObjectId.isValid(productId)) return null;

  const user = await getCurrentUser(userId);
  if (!user) return null;

  const currentWishlist: string[] = Array.isArray(user.wishlist)
    ? user.wishlist.map((id: unknown) => String(id))
    : [];

  const exists = currentWishlist.includes(productId);
  const updated = await getUsersCollection().findOneAndUpdate(
    buildUserFilter(userId),
    exists
      ? ({
          $pull: { wishlist: productId },
          $set: { updatedAt: new Date() },
        } as Record<string, unknown>)
      : ({
          $addToSet: { wishlist: productId },
          $set: { updatedAt: new Date() },
        } as Record<string, unknown>),
    { returnDocument: "after" },
  );

  return {
    wishlisted: !exists,
    wishlist: updated?.wishlist ?? [],
  };
};

export const getWishlistProducts = async (userId: string) => {
  const user = await getCurrentUser(userId);
  const ids: string[] = Array.isArray(user?.wishlist) ? user.wishlist : [];

  const objectIds = ids
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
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
