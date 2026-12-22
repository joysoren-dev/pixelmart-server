import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as categoryService from "./category.service";
import { getParam } from "../../utils/params";

export const getCategories = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const categories = await categoryService.listCategories(includeInactive);
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, description, isActive } = req.body ?? {};
    if (!name || typeof name !== "string") {
      res
        .status(400)
        .json({ success: false, message: "Category name is required" });
      return;
    }

    const created = await categoryService.createCategory({
      name,
      description,
      isActive,
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const updated = await categoryService.updateCategory(
      getParam(req.params.id),
      req.body ?? {},
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "Category not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const deleted = await categoryService.deleteCategory(
      getParam(req.params.id),
    );
    if (!deleted) {
      res.status(404).json({ success: false, message: "Category not found" });
      return;
    }
    res.json({ success: true, message: "Category deleted" });
  } catch (error) {
    next(error);
  }
};
