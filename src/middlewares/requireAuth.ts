import { Request, Response, NextFunction } from "express";
import { getAuth } from "../lib/auth";

const dynamicImport = new Function("specifier", "return import(specifier)");

export type UserRole = "buyer" | "seller" | "admin";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role?: UserRole | string;
    status?: string;
  };
  session?: {
    id: string;
    userId: string;
    expiresAt: Date;
  };
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const auth = await getAuth();
    const { fromNodeHeaders } = await dynamicImport("better-auth/node");
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData || !sessionData.user || !sessionData.session) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: valid session required",
      });
      return;
    }

    const rawUser = sessionData.user as typeof sessionData.user & {
      role?: UserRole | string;
      status?: string;
    };

    req.user = {
      id: rawUser.id,
      email: rawUser.email,
      name: rawUser.name,
      role: rawUser.role,
      status: rawUser.status,
    };

    req.session = {
      id: sessionData.session.id,
      userId: sessionData.session.userId,
      expiresAt: new Date(sessionData.session.expiresAt),
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(401).json({
      success: false,
      message: "Unauthorized: session verification failed",
    });
  }
};
