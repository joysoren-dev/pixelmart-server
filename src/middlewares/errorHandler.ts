import { Request, Response, NextFunction } from "express";

interface HttpError extends Error {
  statusCode?: number;
  status?: number;
}

export const errorHandler = (
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const statusCode = err.statusCode ?? err.status ?? 500;
  console.error("Unhandled error:", err);

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : err.message || "Request failed",
  });
};
