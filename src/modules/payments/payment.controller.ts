import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as paymentService from "./payment.service";

export const createCheckout = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { items, couponCode } = req.body ?? {};
    if (!Array.isArray(items) || items.length === 0) {
      res
        .status(400)
        .json({ success: false, message: "items array is required" });
      return;
    }

    const data = await paymentService.createCheckoutSession(req.user!.id, {
      items,
      couponCode,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const verifySession = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { sessionId } = req.body ?? {};
    if (!sessionId || typeof sessionId !== "string") {
      res
        .status(400)
        .json({ success: false, message: "sessionId is required" });
      return;
    }

    const data = await paymentService.verifyCheckoutSession(
      sessionId,
      req.user!.id,
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
