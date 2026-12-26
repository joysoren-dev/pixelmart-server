import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as orderService from "./order.service";
import { getParam } from "../../utils/params";

function parsePositiveInt(raw: unknown, fallback: number, max = 100): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(1, Math.floor(num)));
}

export const myPurchases = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = parsePositiveInt(req.query.page, 1, 10000);
    const limit = parsePositiveInt(req.query.limit, 10, 50);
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
    const id = getParam(req.params.id).trim();
    const productId = getParam(req.params.productId).trim();

    if (!id || !productId) {
      res.status(400).json({
        success: false,
        message: "Order ID and Product ID are required",
      });
      return;
    }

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

    const hasFile = Boolean(data.downloadUrl || data.fileStorageKey);

    res.json({
      success: true,
      message: data.downloadUrl
        ? "Download authorized"
        : hasFile
          ? "Download authorized (private storage key available)"
          : "Download authorized (no file URL configured on product)",
      url: data.downloadUrl ?? undefined,
      downloadUrl: data.downloadUrl ?? undefined,
      data,
    });
  } catch (error) {
    next(error);
  }
};
