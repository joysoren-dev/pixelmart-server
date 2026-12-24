import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as orderService from "./order.service";
import { getParam } from "../../utils/params";

export const myPurchases = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const result = await orderService.getBuyerPurchases(
      req.user!.id,
      page,
      limit,
    );
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const sellerSales = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await orderService.getSellerSales(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const sellerEarnings = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await orderService.getSellerEarnings(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const downloadPurchasedProduct = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = getParam(req.params.id);
    const productId = getParam(req.params.productId);
    const data = await orderService.getPurchasedProductDownload(
      id,
      productId,
      req.user!.id,
    );

    if (!data) {
      res.status(403).json({
        success: false,
        message: "Forbidden: purchase not verified for this product",
      });
      return;
    }

    res.json({
      success: true,
      message: data.downloadUrl
        ? "Download authorized"
        : "Download authorized (no file URL configured on product)",
      url: data.downloadUrl ?? undefined,
      downloadUrl: data.downloadUrl ?? undefined,
      data,
    });
  } catch (error) {
    next(error);
  }
};
