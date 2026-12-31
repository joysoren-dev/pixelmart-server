import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as productService from "./product.service";
import { ProductQuery, UpdateProductInput } from "./product.type";
import { getParam } from "../../utils/params";

function parseOptionalNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const num = Number(raw);
  return Number.isFinite(num) ? num : undefined;
}

export const getProducts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sortParam =
      typeof req.query.sort === "string" ? req.query.sort : undefined;
    const allowedSort: ProductQuery["sort"][] = [
      "newest",
      "price_asc",
      "price_desc",
      "popular",
      "rating",
    ];

    const query: ProductQuery = {
      search:
        typeof req.query.search === "string" ? req.query.search : undefined,
      category:
        typeof req.query.category === "string" ? req.query.category : undefined,
      fileType:
        typeof req.query.fileType === "string" ? req.query.fileType : undefined,
      sort: allowedSort.includes(sortParam as ProductQuery["sort"])
        ? (sortParam as ProductQuery["sort"])
        : undefined,
      minPrice: parseOptionalNumber(req.query.minPrice),
      maxPrice: parseOptionalNumber(req.query.maxPrice),
      rating: parseOptionalNumber(req.query.rating),
      page: parseOptionalNumber(req.query.page),
      limit: parseOptionalNumber(req.query.limit),
    };

    const result = await productService.listProducts(query);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedProducts = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await productService.getFeaturedProducts();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getTrendingProducts = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await productService.getTrendingProducts();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getMyProducts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await productService.getSellerProducts(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const product = await productService.getProductById(
      getParam(req.params.id),
    );
    if (!product) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      title,
      shortDescription,
      description,
      price,
      discountPrice,
      stock,
      category,
      categoryId,
      fileType,
      tags,
      imageUrl,
      thumbnail,
      downloadUrl,
      productType,
      affiliateUrl,
      status,
    } = req.body ?? {};

    const isAffiliate =
      productType === "affiliate" ||
      (typeof affiliateUrl === "string" && affiliateUrl.trim().length > 0);

    const numericPrice = Number(price);
    const hasStockInput = stock !== undefined && stock !== null && stock !== "";
    const numericStock = hasStockInput
      ? Number(stock)
      : isAffiliate
        ? 999
        : NaN;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      !Number.isFinite(numericStock) ||
      numericStock < 0
    ) {
      res.status(400).json({
        success: false,
        message:
          "title, description, category, non-negative price, and non-negative stock are required",
      });
      return;
    }

    const parsedDiscount =
      discountPrice !== undefined &&
      discountPrice !== null &&
      discountPrice !== ""
        ? Number(discountPrice)
        : undefined;

    if (
      parsedDiscount !== undefined &&
      (!Number.isFinite(parsedDiscount) ||
        parsedDiscount < 0 ||
        parsedDiscount >= numericPrice)
    ) {
      res.status(400).json({
        success: false,
        message: "discountPrice must be non-negative and lower than price",
      });
      return;
    }

    const resolvedImageUrl =
      typeof imageUrl === "string" && imageUrl.trim()
        ? imageUrl.trim()
        : typeof thumbnail === "string" && thumbnail.trim()
          ? thumbnail.trim()
          : undefined;

    const payload = {
      title,
      shortDescription,
      description,
      price: numericPrice,
      discountPrice: parsedDiscount,
      stock: Math.floor(numericStock),
      category,
      categoryId,
      fileType,
      tags: Array.isArray(tags) ? tags : undefined,
      imageUrl: resolvedImageUrl,
      downloadUrl,
      productType: isAffiliate ? "affiliate" : productType,
      affiliateUrl:
        typeof affiliateUrl === "string" ? affiliateUrl.trim() : undefined,
      status: typeof status === "string" ? status : undefined,
    };

    const product = await productService.createProduct(
      payload as Parameters<typeof productService.createProduct>[0],
      req.user!.id,
    );

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const sanitizedInput: UpdateProductInput & {
      affiliateUrl?: string;
      productType?: string;
    } = {};

    if (typeof body.title === "string") sanitizedInput.title = body.title;
    if (typeof body.shortDescription === "string")
      sanitizedInput.shortDescription = body.shortDescription;
    if (typeof body.description === "string")
      sanitizedInput.description = body.description;
    if (typeof body.category === "string")
      sanitizedInput.category = body.category;
    if (typeof body.categoryId === "string")
      sanitizedInput.categoryId = body.categoryId;
    if (typeof body.fileType === "string")
      sanitizedInput.fileType = body.fileType;
    if (typeof body.imageUrl === "string")
      sanitizedInput.imageUrl = body.imageUrl;
    if (typeof body.downloadUrl === "string")
      sanitizedInput.downloadUrl = body.downloadUrl;
    if (typeof body.affiliateUrl === "string")
      sanitizedInput.affiliateUrl = body.affiliateUrl.trim();
    if (typeof body.productType === "string")
      sanitizedInput.productType = body.productType;
    if (Array.isArray(body.tags))
      sanitizedInput.tags = body.tags.map((t) => String(t));

    if (body.price !== undefined && body.price !== "") {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p < 0) {
        res.status(400).json({ success: false, message: "Invalid price" });
        return;
      }
      sanitizedInput.price = p;
    }

    if (body.stock !== undefined && body.stock !== "") {
      const s = Number(body.stock);
      if (!Number.isFinite(s) || s < 0) {
        res.status(400).json({ success: false, message: "Invalid stock" });
        return;
      }
      sanitizedInput.stock = Math.floor(s);
    }

    if (body.discountPrice !== undefined && body.discountPrice !== "") {
      const d = Number(body.discountPrice);
      if (!Number.isFinite(d) || d < 0) {
        res
          .status(400)
          .json({ success: false, message: "Invalid discountPrice" });
        return;
      }
      sanitizedInput.discountPrice = d;
    }

    const result = await productService.updateProduct(
      getParam(req.params.id),
      sanitizedInput as UpdateProductInput,
      req.user!.id,
      req.user?.role ?? "buyer",
    );

    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    if (result.status === "forbidden") {
      res
        .status(403)
        .json({ success: false, message: "Forbidden: not product owner" });
      return;
    }

    res.json({ success: true, data: result.data });
  } catch (error) {
    next(error);
  }
};

export const archiveProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requested = String(req.body?.status ?? "archived")
      .trim()
      .toLowerCase();
    if (requested !== "archived" && requested !== "pending") {
      res.status(400).json({
        success: false,
        message: "status must be 'archived' or 'pending'",
      });
      return;
    }

    const result = await productService.archiveProduct(
      getParam(req.params.id),
      requested,
      req.user!.id,
      req.user?.role ?? "buyer",
    );

    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    if (result.status === "forbidden") {
      res
        .status(403)
        .json({ success: false, message: "Forbidden: not product owner" });
      return;
    }

    res.json({ success: true, data: result.data });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await productService.deleteProduct(
      getParam(req.params.id),
      req.user!.id,
      req.user?.role ?? "buyer",
    );

    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    if (result.status === "forbidden") {
      res
        .status(403)
        .json({ success: false, message: "Forbidden: not product owner" });
      return;
    }

    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};
