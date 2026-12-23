import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyActiveUser } from "../../middlewares/verifyActiveUser";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  changeProductStatus,
  changeUserRole,
  changeUserStatus,
  getProducts,
  getSellerApplications,
  getUsers,
  handleSellerApplication,
  moderateReview,
  stats,
} from "./admin.controller";

const router = Router();

router.use(requireAuth, verifyActiveUser, verifyRole("admin"));

router.get("/stats", stats);
router.get("/users", getUsers);
router.patch("/users/:id/role", changeUserRole);
router.patch("/users/:id/status", changeUserStatus);
router.get("/seller-applications", getSellerApplications);
router.patch("/seller-applications/:userId", handleSellerApplication);

router.get("/products", getProducts);
router.patch("/products/:id/status", changeProductStatus);

router.patch("/reviews/:id/moderate", moderateReview);

export default router;
