import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  archiveProduct,
  createProduct,
  deleteProduct,
  getFeaturedProducts,
  getMyProducts,
  getProduct,
  getProducts,
  getTrendingProducts,
  updateProduct,
} from "./product.controller";

const router = Router();

router.get("/", getProducts);
router.get("/featured", getFeaturedProducts);
router.get("/trending", getTrendingProducts);

router.get(
  "/seller/my-products",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  getMyProducts,
);

router.get("/:id", getProduct);

router.post(
  "/",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  createProduct,
);
router.patch(
  "/:id/archive",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  archiveProduct,
);
router.patch(
  "/:id",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  updateProduct,
);
router.delete(
  "/:id",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  deleteProduct,
);

export default router;
