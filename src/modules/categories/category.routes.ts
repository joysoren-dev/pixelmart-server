import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "./category.controller";

const router = Router();

router.get("/", getCategories);

router.post(
  "/",
  requireAuth,
  verifyActiveUser,
  verifyRole("admin"),
  createCategory,
);
router.patch(
  "/:id",
  requireAuth,
  verifyActiveUser,
  verifyRole("admin"),
  updateCategory,
);
router.delete(
  "/:id",
  requireAuth,
  verifyActiveUser,
  verifyRole("admin"),
  deleteCategory,
);

export default router;
