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
    const cleanComment = typeof comment === "string" ? comment.trim() : "";

    if (
      !productId ||
      typeof rating !== "number" ||
      Number.isNaN(rating) ||
      rating < 1 ||
      rating > 5 ||
      !cleanComment
    ) {
      res.status(400).json({
        success: false,
        message: "productId, rating (1-5), and comment are required",
      });
      return;
    }

    const data = await reviewService.createReview(req.user!.id, {
      productId: String(productId).trim(),
      rating,
      comment: cleanComment,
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
    const { rating, comment } = req.body ?? {};
    const payload: { rating?: number; comment?: string } = {};

    if (rating !== undefined) {
      if (
        typeof rating !== "number" ||
        Number.isNaN(rating) ||
        rating < 1 ||
        rating > 5
      ) {
        res.status(400).json({
          success: false,
          message: "rating must be a number between 1 and 5",
        });
        return;
      }
      payload.rating = rating;
    }

    if (comment !== undefined) {
      const cleanComment = typeof comment === "string" ? comment.trim() : "";
      if (!cleanComment) {
        res.status(400).json({
          success: false,
          message: "comment cannot be empty",
        });
        return;
      }
      payload.comment = cleanComment;
    }

    const result = await reviewService.updateReview(
      getParam(req.params.id),
      req.user!.id,
      payload,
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
    if (result.status === "removed") {
      res.status(400).json({
        success: false,
        message: "Cannot edit a review removed by admin",
      });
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
