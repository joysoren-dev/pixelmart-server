import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  becomeSeller,
  featuredCreators,
  getMe,
  getWishlist,
  requestVerification,
  toggleWishlist,
  updateMe,
} from "./user.controller";

const router = Router();

router.get("/featured-creators", featuredCreators);

router.get("/me", requireAuth, verifyActiveUser, getMe);
router.patch("/me", requireAuth, verifyActiveUser, updateMe);

router.post(
  "/become-seller",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer"),
  becomeSeller,
);
router.post(
  "/wishlist/:productId",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer"),
  toggleWishlist,
);
router.get(
  "/wishlist",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer"),
  getWishlist,
);

router.post(
  "/seller-verification",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller"),
  requestVerification,
);

export default router;
