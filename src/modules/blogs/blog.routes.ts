import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth";
import { verifyRole } from "../../middlewares/verifyRole";
import {
  handleCreateBlog,
  handleDeleteBlog,
  handleGetBlogBySlug,
  handleListBlogs,
  handleUpdateBlog,
} from "./blog.controller";

const router = Router();

// Public read endpoints
router.get("/", handleListBlogs);
router.get("/:slug", handleGetBlogBySlug);

// Admin write endpoints
router.post("/", requireAuth, verifyRole("admin"), handleCreateBlog);
router.patch("/:id", requireAuth, verifyRole("admin"), handleUpdateBlog);
router.delete("/:id", requireAuth, verifyRole("admin"), handleDeleteBlog);

export default router;
