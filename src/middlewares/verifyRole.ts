import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./requireAuth";

export type UserRole = "buyer" | "seller" | "admin";

export const verifyRole = (...allowedRoles: UserRole[]) => {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    const role = (req.user?.role ?? "buyer") as UserRole;

    if (!allowedRoles.includes(role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden: insufficient permissions",
      });
      return;
    }

    next();
  };
};
