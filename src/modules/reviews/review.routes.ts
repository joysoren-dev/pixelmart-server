import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  createReview,
  deleteReview,
  homeReviews,
  myReviews,
  productReviews,
  sellerProductReviews,
  updateReview,
} from "./review.controller";

const router = Router();

router.get("/home", homeReviews);
router.get("/product/:productId", productReviews);

router.get("/buyer/my-reviews", requireAuth, verifyActiveUser, myReviews);
router.get(
  "/seller/product-reviews",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  sellerProductReviews,
);

router.post("/", requireAuth, verifyActiveUser, createReview);
router.patch("/:id", requireAuth, verifyActiveUser, updateReview);
router.delete("/:id", requireAuth, verifyActiveUser, deleteReview);

export default router;
