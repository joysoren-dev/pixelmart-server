import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  downloadPurchasedProduct,
  myPurchases,
  sellerEarnings,
  sellerSales,
} from "./order.controller";

const router = Router();

router.get(
  "/buyer/my-purchases",
  requireAuth,
  verifyActiveUser,
  verifyRole("buyer", "seller", "admin"),
  myPurchases,
);
router.get(
  "/seller/sales",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  sellerSales,
);
router.get(
  "/seller/earnings",
  requireAuth,
  verifyActiveUser,
  verifyRole("seller", "admin"),
  sellerEarnings,
);
router.get(
  "/:id/download/:productId",
  requireAuth,
  verifyActiveUser,
  downloadPurchasedProduct,
);

export default router;
