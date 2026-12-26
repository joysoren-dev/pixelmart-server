import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";

const USER_COLLECTION = "user";

const buildUserFilter = (userId: string) =>
  ObjectId.isValid(userId)
    ? ({ $or: [{ _id: new ObjectId(userId) }, { id: userId }] } as Record<
        string,
        unknown
      >)
    : ({ id: userId } as Record<string, unknown>);

export const getAdminStats = async () => {
  const db = getDB();

  const [
    totalUsers,
    totalSellers,
    pendingSellerApps,
    totalProducts,
    pendingProducts,
    totalOrders,
    revenueAgg,
  ] = await Promise.all([
    db.collection(USER_COLLECTION).countDocuments({}),
    db.collection(USER_COLLECTION).countDocuments({ role: "seller" }),
    db
      .collection(USER_COLLECTION)
      .countDocuments({ "sellerApplication.status": "pending" }),
    db.collection("products").countDocuments({}),
    db.collection("products").countDocuments({ status: "pending" }),
    db.collection("orders").countDocuments({ orderStatus: "completed" }),
    db
      .collection("orders")
      .aggregate([
        { $match: { orderStatus: "completed" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$finalAmount" },
          },
        },
      ])
      .toArray(),
  ]);

  const totalRevenue = Number((revenueAgg[0]?.totalRevenue ?? 0).toFixed(2));
  const platformCommission = Number((totalRevenue * 0.1).toFixed(2));

  return {
    totalUsers,
    totalSellers,
    pendingSellerApps,
    totalProducts,
    pendingProducts,
    totalOrders,
    totalRevenue,
    platformCommission,
  };
};

export const listUsers = async (role?: string, status?: string) => {
  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (status) filter.status = status;

  return getDB()
    .collection(USER_COLLECTION)
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

export const listSellerApplications = async (status?: string) => {
  const filter: Record<string, unknown> =
    status && status !== "all"
      ? { "sellerApplication.status": status }
      : {
          $or: [{ sellerApplication: { $exists: true } }, { role: "seller" }],
        };

  return getDB()
    .collection(USER_COLLECTION)
    .find(filter)
    .sort({ "sellerApplication.submittedAt": -1, createdAt: -1 })
    .toArray();
};

export const updateUserRole = async (
  userId: string,
  role: "buyer" | "seller" | "admin",
) => {
  return getDB()
    .collection(USER_COLLECTION)
    .findOneAndUpdate(
      buildUserFilter(userId),
      { $set: { role, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
};

export const updateUserStatus = async (
  userId: string,
  status: "active" | "blocked",
) => {
  return getDB()
    .collection(USER_COLLECTION)
    .findOneAndUpdate(
      buildUserFilter(userId),
      { $set: { status, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
};

export const reviewSellerApplication = async (
  userId: string,
  decision: "approved" | "rejected",
) => {
  const updateFields: Record<string, unknown> = {
    "sellerApplication.status": decision,
    "sellerApplication.reviewedAt": new Date(),
    updatedAt: new Date(),
  };

  if (decision === "approved") {
    updateFields.role = "seller";
  }

  return getDB()
    .collection(USER_COLLECTION)
    .findOneAndUpdate(
      buildUserFilter(userId),
      { $set: updateFields },
      { returnDocument: "after" },
    );
};

export const listAllProducts = async (status?: string) => {
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;

  return getDB()
    .collection("products")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

export const updateProductStatus = async (
  productId: string,
  status: "pending" | "approved" | "rejected" | "archived",
  rejectionReason?: string,
) => {
  if (!ObjectId.isValid(productId)) return null;

  const updateFields: Record<string, unknown> = {
    status,
    updatedAt: new Date(),
  };

  if (status === "rejected") {
    updateFields.rejectionReason =
      rejectionReason?.trim() || "Rejected by admin";
  } else if (status === "approved") {
    updateFields.rejectionReason = undefined;
  }

  return getDB()
    .collection("products")
    .findOneAndUpdate(
      { _id: new ObjectId(productId) },
      { $set: updateFields },
      { returnDocument: "after" },
    );
};

export const deleteProduct = async (productId: string) => {
  if (!ObjectId.isValid(productId)) return null;

  return getDB()
    .collection("products")
    .findOneAndDelete({ _id: new ObjectId(productId) });
};

export const listOrders = async (status?: string) => {
  const filter: Record<string, unknown> = {};
  if (status) filter.orderStatus = status;

  return getDB()
    .collection("orders")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

export const listPayments = async (status?: string) => {
  const filter: Record<string, unknown> = {};
  if (status) {
    filter.$or = [{ paymentStatus: status }, { status }];
  }

  return getDB()
    .collection("payments")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

export const listReviews = async () => {
  return getDB()
    .collection("reviews")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

export const moderateReview = async (
  reviewId: string,
  isRemovedByAdmin: boolean,
  moderationReason?: string,
) => {
  if (!ObjectId.isValid(reviewId)) return null;

  return getDB()
    .collection("reviews")
    .findOneAndUpdate(
      { _id: new ObjectId(reviewId) },
      {
        $set: {
          isRemovedByAdmin,
          moderationReason: isRemovedByAdmin
            ? (moderationReason?.trim() ?? "")
            : "",
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
};
