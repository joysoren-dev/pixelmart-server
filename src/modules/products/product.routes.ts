import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct,
} from "./product.controller";

const router = Router();

router.get("/", getProducts);
router.get("/:id", getProduct);

router.post("/", requireAuth, createProduct);
router.patch("/:id", requireAuth, updateProduct);
router.delete("/:id", requireAuth, deleteProduct);

export default router;
