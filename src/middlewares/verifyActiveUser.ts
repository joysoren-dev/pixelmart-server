import { Response, NextFunction } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db";
import { AuthenticatedRequest } from "./requireAuth";

export const verifyActiveUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: valid session required",
      });
      return;
    }

    const db = getDB();
    const filter = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
      : { id: userId };

    const userDoc = await db
      .collection("user")
      .findOne(filter as Record<string, unknown>);

    if (!userDoc) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: user account not found",
      });
      return;
    }

    const status = String(userDoc.status ?? "active").toLowerCase();
    if (status === "blocked") {
      res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
      return;
    }

    const normalizedRole = String(userDoc.role ?? req.user?.role ?? "buyer")
      .trim()
      .toLowerCase();

    req.user = {
      ...req.user!,
      role: normalizedRole,
      status,
    };

    next();
  } catch (error) {
    next(error);
  }
};
