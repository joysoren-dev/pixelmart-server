import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  handleAdminListBlogs,
  handleCreateBlog,
  handleDeleteBlog,
  handleGetBlogBySlug,
  handleListBlogs,
  handleUpdateBlog,
} from "./blog.controller";

const router = Router();

// Admin read endpoint (returns drafts + published)
router.get(
  "/admin/list",
  requireAuth,
  verifyRole("admin"),
  handleAdminListBlogs,
);

// Public read endpoints
router.get("/", handleListBlogs);
router.get("/:slug", handleGetBlogBySlug);

// Admin write endpoints
router.post("/", requireAuth, verifyRole("admin"), handleCreateBlog);
router.patch("/:id", requireAuth, verifyRole("admin"), handleUpdateBlog);
router.delete("/:id", requireAuth, verifyRole("admin"), handleDeleteBlog);

export default router;
