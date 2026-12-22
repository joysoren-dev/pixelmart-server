import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import { createCheckout, verifySession } from "./payment.controller";

const router = Router();

router.post(
  "/create-checkout-session",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer", "seller", "admin"),
  createCheckout,
);
router.post(
  "/verify-session",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer", "seller", "admin"),
  verifySession,
);

export default router;
