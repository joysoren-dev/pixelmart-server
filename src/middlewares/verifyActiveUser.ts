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
      .collection("users")
      .findOne(filter as Record<string, unknown>);
    const status =
      (userDoc?.status as string | undefined) ?? req.user?.status ?? "active";

    if (status === "blocked") {
      res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
      return;
    }

    req.user = {
      ...req.user!,
      role: (userDoc?.role as string | undefined) ?? req.user?.role ?? "buyer",
      status,
    };

    next();
  } catch (error) {
    next(error);
  }
};
