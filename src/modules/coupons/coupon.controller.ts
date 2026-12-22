import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as couponService from "./coupon.service";
import { getParam } from "../../utils/params";

export const getCoupons = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await couponService.listCoupons();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createCoupon = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { code, discountType, discountValue, expiresAt } = req.body ?? {};
    if (
      !code ||
      !["percentage", "fixed"].includes(discountType) ||
      typeof discountValue !== "number"
    ) {
      res.status(400).json({
        success: false,
        message:
          "code, discountType ('percentage' | 'fixed'), and numeric discountValue are required",
      });
      return;
    }

    const data = await couponService.createCoupon({
      code,
      discountType,
      discountValue,
      expiresAt,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const validateCoupon = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { code, subtotal } = req.body ?? {};
    if (!code || typeof subtotal !== "number") {
      res.status(400).json({
        success: false,
        message: "code and numeric subtotal are required",
      });
      return;
    }

    const data = await couponService.validateCoupon(code, subtotal);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const deleteCoupon = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const deleted = await couponService.deleteCoupon(getParam(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: "Coupon not found" });
      return;
    }
    res.json({ success: true, message: "Coupon deleted" });
  } catch (error) {
    next(error);
  }
};
