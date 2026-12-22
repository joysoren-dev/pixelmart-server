import { Response } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as productService from "./product.service";

export const getProducts = async (
  _req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const products = await productService.listProducts();
    res.json({ success: true, data: products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch products" });
  }
};

export const getProduct = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, data: product });
  } catch (error) {
    console.error("Error fetching product:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to fetch product" });
  }
};

export const createProduct = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { title, description, price, stock, category, imageUrl } =
      req.body ?? {};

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

    const userId = req.user!.id;
    const product = await productService.createProduct(
      { title, description, price, stock, category, imageUrl },
      userId,
    );

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    console.error("Error creating product:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to create product" });
  }
};

export const updateProduct = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const updated = await productService.updateProduct(
      req.params.id,
      req.body ?? {},
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating product:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to update product" });
  }
};

export const deleteProduct = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const deleted = await productService.deleteProduct(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to delete product" });
  }
};
