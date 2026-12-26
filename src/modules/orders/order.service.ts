import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { Order, OrderItem } from "./order.types";

const getOrdersCollection = () => getDB().collection<Order>("orders");

function toNum(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export const getBuyerPurchases = async (
  buyerId: string,
  page = 1,
  limit = 10,
) => {
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const safeLimit = Math.min(
    50,
    Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 10),
  );
  const skip = (safePage - 1) * safeLimit;

  const col = getOrdersCollection();
  const [items, total] = await Promise.all([
    col
      .find({ buyerId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
    col.countDocuments({ buyerId }),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
};

export const getSellerSales = async (sellerId: string) => {
  const orders = await getOrdersCollection()
    .find({
      $or: [{ orderStatus: "completed" }, { paymentStatus: "paid" }],
      "items.sellerId": sellerId,
    } as Record<string, unknown>)
    .sort({ createdAt: -1 })
    .toArray();

  const sales: Array<OrderItem & { orderId: string; purchasedAt: Date }> = [];
  for (const order of orders) {
    const items = Array.isArray(order.items) ? order.items : [];
    for (const item of items) {
      if (String(item.sellerId) === sellerId) {
        sales.push({
          ...item,
          grossSale: toNum(item.grossSale),
          commission: toNum(item.commission),
          netEarnings: toNum(item.netEarnings),
          orderId: String(order._id),
          purchasedAt: order.createdAt,
        });
      }
    }
  }

  return sales;
};

export const getSellerEarnings = async (sellerId: string) => {
  const sales = await getSellerSales(sellerId);
  const gross = sales.reduce((sum, s) => sum + toNum(s.grossSale), 0);
  const commission = sales.reduce((sum, s) => sum + toNum(s.commission), 0);
  const net = sales.reduce((sum, s) => sum + toNum(s.netEarnings), 0);

  return {
    totalSalesCount: sales.length,
    grossEarnings: Number(gross.toFixed(2)),
    commissionTotal: Number(commission.toFixed(2)),
    netEarnings: Number(net.toFixed(2)),
  };
};

export const verifyProductPurchase = async (
  orderId: string,
  productId: string,
  buyerId: string,
) => {
  if (!ObjectId.isValid(orderId)) return false;

  const order = await getOrdersCollection().findOne({
    _id: new ObjectId(orderId) as unknown as string,
    buyerId,
    $or: [{ orderStatus: "completed" }, { paymentStatus: "paid" }],
  } as Record<string, unknown>);

  if (!order) return false;
  const items = Array.isArray(order.items) ? order.items : [];
  const targetId = String(productId).trim();
  return items.some((item) => String(item.productId) === targetId);
};

export const getPurchasedProductDownload = async (
  orderId: string,
  productId: string,
  buyerId: string,
) => {
  const allowed = await verifyProductPurchase(orderId, productId, buyerId);
  if (!allowed) return null;

  const productsCol = getDB().collection("products");
  const filter = ObjectId.isValid(productId)
    ? { _id: new ObjectId(productId) }
    : ({ _id: productId } as unknown as Record<string, unknown>);

  const product = await productsCol.findOne(filter as Record<string, never>);
  const record = product as Record<string, unknown> | null;

  const downloadUrl =
    (typeof record?.downloadUrl === "string" && record.downloadUrl.trim()) ||
    (typeof record?.fileUrl === "string" && record.fileUrl.trim()) ||
    (typeof record?.assetUrl === "string" && record.assetUrl.trim()) ||
    null;

  const fileStorageKey =
    typeof record?.fileStorageKey === "string" && record.fileStorageKey.trim()
      ? record.fileStorageKey.trim()
      : null;

  return {
    orderId,
    productId,
    downloadUrl,
    fileStorageKey,
  };
};
