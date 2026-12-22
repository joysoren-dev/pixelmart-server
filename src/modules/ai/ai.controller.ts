import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../../middlewares/requireAuth";
import { recommendProducts } from "./ai.service";

export const recommend = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { prompt, budget, category } = req.body ?? {};
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ success: false, message: "prompt is required" });
      return;
    }

    const parsedBudget =
      budget !== undefined && budget !== null && budget !== ""
        ? Number(budget)
        : undefined;

    const data = await recommendProducts({
      prompt: prompt.trim(),
      budget: parsedBudget,
      category: typeof category === "string" ? category : undefined,
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
