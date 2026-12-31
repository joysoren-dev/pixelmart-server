import { Filter, ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import {
  CreateProductInput,
  Product,
  ProductQuery,
  ProductStatus,
  UpdateProductInput,
} from "./product.type";

export type { UpdateProductInput };

type AffiliateProductInput = CreateProductInput & {
  affiliateUrl?: string;
  productType?: string;
  status?: ProductStatus;
};

type AffiliateUpdateInput = UpdateProductInput & {
  affiliateUrl?: string;
  productType?: string;
};

const getProductsCollection = () => getDB().collection<Product>("products");

const toSlug = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

function toFiniteNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const ALLOWED_STATUSES: ProductStatus[] = [
  "pending",
  "approved",
  "rejected",
  "archived",
];

export const listProducts = async (query: ProductQuery = {}) => {
  const filter: Filter<Product> = { status: "approved" };

  if (query.search?.trim()) {
    const regex = new RegExp(query.search.trim(), "i");
    filter.$or = [
      { title: regex },
      { shortDescription: regex },
      { description: regex },
      { category: regex },
      { tags: regex },
    ];
  }

  if (query.category?.trim()) {
    const cat = query.category.trim();
    filter.$and = [
      ...(filter.$and ?? []),
      { $or: [{ category: cat }, { categoryId: cat }] },
    ];
  }

  if (query.fileType?.trim()) {
    filter.fileType = query.fileType.trim().toLowerCase();
  }

  if (query.rating !== undefined && Number.isFinite(query.rating)) {
    filter.averageRating = { $gte: query.rating };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (query.minPrice !== undefined && Number.isFinite(query.minPrice)) {
      priceFilter.$gte = query.minPrice;
    }
    if (query.maxPrice !== undefined && Number.isFinite(query.maxPrice)) {
      priceFilter.$lte = query.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      filter.price = priceFilter;
    }
  }

  let sort: Record<string, 1 | -1> = { createdAt: -1 };
  switch (query.sort) {
    case "price_asc":
      sort = { price: 1 };
      break;
    case "price_desc":
      sort = { price: -1 };
      break;
    case "popular":
      sort = { totalSales: -1, createdAt: -1 };
      break;
    case "rating":
      sort = { averageRating: -1, reviewCount: -1 };
      break;
    default:
      sort = { createdAt: -1 };
  }

  const page = Math.max(1, toFiniteNumber(query.page, 1));
  const limit = Math.min(50, Math.max(1, toFiniteNumber(query.limit, 12)));
  const skip = (page - 1) * limit;

  const col = getProductsCollection();
  const [items, total] = await Promise.all([
    col.find(filter).sort(sort).skip(skip).limit(limit).toArray(),
    col.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getFeaturedProducts = async () => {
  return getProductsCollection()
    .find({ status: "approved" })
    .sort({ averageRating: -1, totalSales: -1, createdAt: -1 })
    .limit(6)
    .toArray();
};

export const getTrendingProducts = async () => {
  return getProductsCollection()
    .find({ status: "approved" })
    .sort({ totalSales: -1, createdAt: -1 })
    .limit(10)
    .toArray();
};

export const getSellerProducts = async (sellerId: string) => {
  return getProductsCollection()
    .find({ $or: [{ sellerId }, { createdBy: sellerId }] })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getProductById = async (id: string) => {
  if (!ObjectId.isValid(id)) return null;
  return getProductsCollection().findOne({
    _id: new ObjectId(id) as unknown as string,
  });
};

export const createProduct = async (
  rawInput: CreateProductInput,
  userId: string,
) => {
  const input = rawInput as AffiliateProductInput;
  const now = new Date();
  const price = Math.max(0, toFiniteNumber(input.price, 0));
  const stock = Math.max(0, Math.floor(toFiniteNumber(input.stock, 0)));
  const discountPrice =
    typeof input.discountPrice === "number" &&
    Number.isFinite(input.discountPrice) &&
    input.discountPrice > 0 &&
    input.discountPrice < price
      ? input.discountPrice
      : undefined;

  const trimmedAffiliateUrl = input.affiliateUrl?.trim() || undefined;
  const resolvedProductType =
    input.productType === "affiliate" || Boolean(trimmedAffiliateUrl)
      ? "affiliate"
      : "native";

  const requestedStatus =
    input.status && ALLOWED_STATUSES.includes(input.status)
      ? input.status
      : "pending";

  const doc: Omit<Product, "_id"> & {
    affiliateUrl?: string;
    productType?: string;
  } = {
    sellerId: userId,
    createdBy: userId,
    categoryId: input.categoryId?.trim(),
    title: input.title.trim(),
    slug: `${toSlug(input.title)}-${Date.now().toString(36)}`,
    shortDescription: input.shortDescription?.trim() ?? "",
    description: input.description.trim(),
    price,
    discountPrice,
    stock,
    category: input.category.trim(),
    fileType: input.fileType?.trim().toLowerCase(),
    tags: input.tags?.map((t: string) => t.trim()).filter(Boolean) ?? [],
    imageUrl: input.imageUrl?.trim(),
    downloadUrl: input.downloadUrl?.trim(),
    affiliateUrl: trimmedAffiliateUrl,
    productType: resolvedProductType,
    status: requestedStatus,
    totalSales: 0,
    averageRating: 0,
    reviewCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getProductsCollection().insertOne(doc as Product);
  return { _id: result.insertedId, ...doc };
};

export const updateProduct = async (
  id: string,
  rawInput: UpdateProductInput,
  userId: string,
  role: string,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getProductById(id);
  if (!existing) return { status: "not_found" as const };

  const ownerId = existing.sellerId || existing.createdBy;
  if (role !== "admin" && ownerId !== userId) {
    return { status: "forbidden" as const };
  }

  const input = rawInput as AffiliateUpdateInput;
  const updateFields: Partial<Product> & {
    updatedAt: Date;
    affiliateUrl?: string;
    productType?: string;
  } = {
    updatedAt: new Date(),
  };

  const nextPrice =
    input.price !== undefined
      ? Math.max(0, toFiniteNumber(input.price, existing.price))
      : existing.price;

  if (input.title !== undefined) updateFields.title = input.title.trim();
  if (input.shortDescription !== undefined)
    updateFields.shortDescription = input.shortDescription.trim();
  if (input.description !== undefined)
    updateFields.description = input.description.trim();
  if (input.price !== undefined) updateFields.price = nextPrice;
  if (input.discountPrice !== undefined) {
    updateFields.discountPrice =
      input.discountPrice > 0 && input.discountPrice < nextPrice
        ? input.discountPrice
        : undefined;
  }
  if (input.stock !== undefined)
    updateFields.stock = Math.max(
      0,
      Math.floor(toFiniteNumber(input.stock, existing.stock)),
    );
  if (input.category !== undefined)
    updateFields.category = input.category.trim();
  if (input.categoryId !== undefined)
    updateFields.categoryId = input.categoryId.trim();
  if (input.fileType !== undefined)
    updateFields.fileType = input.fileType.trim().toLowerCase();
  if (input.tags !== undefined) updateFields.tags = input.tags;
  if (input.imageUrl !== undefined)
    updateFields.imageUrl = input.imageUrl.trim();
  if (input.downloadUrl !== undefined)
    updateFields.downloadUrl = input.downloadUrl.trim();
  if (input.affiliateUrl !== undefined) {
    const trimmedUrl = input.affiliateUrl.trim();
    updateFields.affiliateUrl = trimmedUrl;
    if (trimmedUrl && !input.productType) {
      updateFields.productType = "affiliate";
    }
  }
  if (input.productType !== undefined)
    updateFields.productType = input.productType.trim();

  if (role !== "admin") {
    updateFields.status = "pending";
    updateFields.rejectionReason = undefined;
  }

  const updated = await getProductsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as string },
    { $set: updateFields },
    { returnDocument: "after" },
  );

  return { status: "ok" as const, data: updated };
};

export const archiveProduct = async (
  id: string,
  targetStatus: Extract<ProductStatus, "archived" | "pending">,
  userId: string,
  role: string,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getProductById(id);
  if (!existing) return { status: "not_found" as const };

  const ownerId = existing.sellerId || existing.createdBy;
  if (role !== "admin" && ownerId !== userId) {
    return { status: "forbidden" as const };
  }

  const updated = await getProductsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as string },
    { $set: { status: targetStatus, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  return { status: "ok" as const, data: updated };
};

export const deleteProduct = async (
  id: string,
  userId: string,
  role: string,
) => {
  if (!ObjectId.isValid(id)) return { status: "not_found" as const };

  const existing = await getProductById(id);
  if (!existing) return { status: "not_found" as const };

  const ownerId = existing.sellerId || existing.createdBy;
  if (role !== "admin" && ownerId !== userId) {
    return { status: "forbidden" as const };
  }

  await getProductsCollection().deleteOne({
    _id: new ObjectId(id) as unknown as string,
  });
  return { status: "ok" as const };
};
