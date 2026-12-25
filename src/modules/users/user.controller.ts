import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import * as userService from "./user.service";
import { getParam } from "../../utils/params";

export const getMe = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await userService.getCurrentUser(
      req.user!.id,
      req.user?.email,
    );
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, image, phone, bio } = req.body ?? {};
    const updated = await userService.updateCurrentUser(
      req.user!.id,
      { name, image, phone, bio },
      req.user?.email,
    );
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const becomeSeller = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { storeName, storeDescription, portfolioUrl } = req.body ?? {};
    if (!storeName || !storeDescription) {
      res.status(400).json({
        success: false,
        message: "storeName and storeDescription are required",
      });
      return;
    }

    const updated = await userService.submitSellerApplication(
      req.user!.id,
      { storeName, storeDescription, portfolioUrl },
      req.user?.email,
    );
    res.status(201).json({ success: true, data: updated?.sellerApplication });
  } catch (error) {
    next(error);
  }
};

export const toggleWishlist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const productId = getParam(req.params.productId)?.trim();
    if (!productId) {
      res.status(400).json({ success: false, message: "Invalid productId" });
      return;
    }

    const result = await userService.toggleWishlist(
      req.user!.id,
      productId,
      req.user?.email,
    );
    if (!result) {
      res
        .status(400)
        .json({ success: false, message: "Invalid productId or user" });
      return;
    }
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getWishlist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const items = await userService.getWishlistProducts(
      req.user!.id,
      req.user?.email,
    );
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const requestVerification = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { details } = req.body ?? {};
    if (!details) {
      res.status(400).json({ success: false, message: "details is required" });
      return;
    }

    const updated = await userService.submitSellerVerification(
      req.user!.id,
      details,
      req.user?.email,
    );
    res.status(201).json({ success: true, data: updated?.sellerVerification });
  } catch (error) {
    next(error);
  }
};

export const featuredCreators = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const creators = await userService.getFeaturedCreators();
    res.json({ success: true, data: creators });
  } catch (error) {
    next(error);
  }
};
