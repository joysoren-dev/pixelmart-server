import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as reviewService from "./review.service";
import { getParam } from "../../utils/params";

export const homeReviews = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await reviewService.getHomeReviews();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const productReviews = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await reviewService.getProductReviews(
      getParam(req.params.productId),
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const myReviews = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await reviewService.getBuyerReviews(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const sellerProductReviews = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await reviewService.getSellerProductReviews(req.user!.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { productId, rating, comment } = req.body ?? {};
    if (
      !productId ||
      typeof rating !== "number" ||
      rating < 1 ||
      rating > 5 ||
      !comment
    ) {
      res.status(400).json({
        success: false,
        message: "productId, rating (1-5), and comment are required",
      });
      return;
    }

    const data = await reviewService.createReview(req.user!.id, {
      productId,
      rating,
      comment,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await reviewService.updateReview(
      getParam(req.params.id),
      req.user!.id,
      req.body ?? {},
    );
    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Review not found" });
      return;
    }
    if (result.status === "forbidden") {
      res
        .status(403)
        .json({ success: false, message: "Forbidden: not review owner" });
      return;
    }
    res.json({ success: true, data: result.data });
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await reviewService.deleteReview(
      getParam(req.params.id),
      req.user!.id,
      req.user?.role ?? "buyer",
    );
    if (result.status === "not_found") {
      res.status(404).json({ success: false, message: "Review not found" });
      return;
    }
    if (result.status === "forbidden") {
      res
        .status(403)
        .json({ success: false, message: "Forbidden: not review owner" });
      return;
    }
    res.json({ success: true, message: "Review deleted" });
  } catch (error) {
    next(error);
  }
};
