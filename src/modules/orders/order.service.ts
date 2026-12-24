import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { Order, OrderItem } from "./order.types";

const getOrdersCollection = () => getDB().collection<Order>("orders");

export const getBuyerPurchases = async (
  buyerId: string,
  page = 1,
  limit = 10,
) => {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(50, Math.max(1, limit));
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
    .find({ orderStatus: "completed", "items.sellerId": sellerId })
    .sort({ createdAt: -1 })
    .toArray();

  const sales: Array<OrderItem & { orderId: string; purchasedAt: Date }> = [];
  for (const order of orders) {
    for (const item of order.items) {
      if (item.sellerId === sellerId) {
        sales.push({
          ...item,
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
  const gross = sales.reduce((sum, s) => sum + s.grossSale, 0);
  const commission = sales.reduce((sum, s) => sum + s.commission, 0);
  const net = sales.reduce((sum, s) => sum + s.netEarnings, 0);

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
    orderStatus: "completed",
  });

  if (!order) return false;
  return order.items.some((item) => item.productId === productId);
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
    (typeof record?.downloadUrl === "string" && record.downloadUrl) ||
    (typeof record?.fileUrl === "string" && record.fileUrl) ||
    (typeof record?.assetUrl === "string" && record.assetUrl) ||
    (typeof record?.thumbnail === "string" && record.thumbnail) ||
    null;

  return {
    orderId,
    productId,
    downloadUrl,
  };
};
