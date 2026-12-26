import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as adminService from "./admin.service";
import { getParam } from "../../utils/params";

export const stats = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await adminService.getAdminStats();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const role =
      typeof req.query.role === "string" ? req.query.role : undefined;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await adminService.listUsers(role, status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const changeUserRole = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { role } = req.body ?? {};
    if (!["buyer", "seller", "admin"].includes(role)) {
      res.status(400).json({ success: false, message: "Invalid role" });
      return;
    }

    const updated = await adminService.updateUserRole(
      getParam(req.params.id),
      role,
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const changeUserStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status } = req.body ?? {};
    if (!["active", "blocked"].includes(status)) {
      res.status(400).json({ success: false, message: "Invalid status" });
      return;
    }

    const updated = await adminService.updateUserStatus(
      getParam(req.params.id),
      status,
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const getSellerApplications = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await adminService.listSellerApplications(status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const handleSellerApplication = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { decision } = req.body ?? {};
    if (!["approved", "rejected"].includes(decision)) {
      res.status(400).json({
        success: false,
        message: "decision must be 'approved' or 'rejected'",
      });
      return;
    }

    const updated = await adminService.reviewSellerApplication(
      getParam(req.params.userId),
      decision,
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const getProducts = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await adminService.listAllProducts(status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const changeProductStatus = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status, rejectionReason } = req.body ?? {};
    if (!["pending", "approved", "rejected", "archived"].includes(status)) {
      res
        .status(400)
        .json({ success: false, message: "Invalid product status" });
      return;
    }

    if (
      status === "rejected" &&
      (!rejectionReason || !String(rejectionReason).trim())
    ) {
      res.status(400).json({
        success: false,
        message: "rejectionReason is required when rejecting a product",
      });
      return;
    }

    const updated = await adminService.updateProductStatus(
      getParam(req.params.id),
      status,
      rejectionReason,
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, data: updated });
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
    const deleted = await adminService.deleteProduct(getParam(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: "Product not found" });
      return;
    }
    res.json({ success: true, data: deleted });
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await adminService.listOrders(status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await adminService.listPayments(status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getReviews = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await adminService.listReviews();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const moderateReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { isRemovedByAdmin, moderationReason } = req.body ?? {};
    if (typeof isRemovedByAdmin !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isRemovedByAdmin boolean is required",
      });
      return;
    }

    const updated = await adminService.moderateReview(
      getParam(req.params.id),
      isRemovedByAdmin,
      moderationReason,
    );
    if (!updated) {
      res.status(404).json({ success: false, message: "Review not found" });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
