import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./requireAuth";

export type UserRole = "buyer" | "seller" | "admin";

export const verifyRole = (...allowedRoles: UserRole[]) => {
  const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase());

  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    const role = String(req.user?.role ?? "buyer")
      .trim()
      .toLowerCase();

    if (!normalizedAllowed.includes(role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden: insufficient permissions",
      });
      return;
    }

    next();
  };
};
