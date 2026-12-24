import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as productService from "./product.service";
import { ProductQuery } from "./product.type";
import { getParam } from "../../utils/params";

export const getProducts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query: ProductQuery = {
      search:
        typeof req.query.search === "string" ? req.query.search : undefined,
      category:
        typeof req.query.category === "string" ? req.query.category : undefined,
      fileType:
        typeof req.query.fileType === "string" ? req.query.fileType : undefined,
      sort:
        typeof req.query.sort === "string"
          ? (req.query.sort as ProductQuery["sort"])
          : undefined,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      rating: req.query.rating ? Number(req.query.rating) : undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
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
      downloadUrl,
    } = req.body ?? {};

    if (
      !title ||
      !description ||
      typeof price !== "number" ||
      typeof stock !== "number" ||
      !category
    ) {
      res.status(400).json({
        success: false,
        message:
          "title, description, category, numeric price, and numeric stock are required",
      });
      return;
    }

    const product = await productService.createProduct(
      {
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
        downloadUrl,
      },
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
    const result = await productService.updateProduct(
      getParam(req.params.id),
      req.body ?? {},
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
