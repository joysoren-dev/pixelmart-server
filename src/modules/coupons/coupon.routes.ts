import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  validateCoupon,
} from "./coupon.controller";

const router = Router();

router.post("/validate", requireAuth, verifyActiveUser, validateCoupon);

router.get("/", requireAuth, verifyActiveUser, verifyRole("admin"), getCoupons);
router.post(
  "/",
  requireAuth,
  verifyActiveUser,
  verifyRole("admin"),
  createCoupon,
);
router.delete(
  "/:id",
  requireAuth,
  verifyActiveUser,
  verifyRole("admin"),
  deleteCoupon,
);

export default router;
