import type { Request, Response } from "express";
import {
  createBlogPost,
  deleteBlogPost,
  getBlogPostBySlug,
  listBlogPosts,
  updateBlogPost,
} from "./blog.service";

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    role?: string;
    email?: string;
  };
  session?: {
    user?: {
      id?: string;
      role?: string;
      email?: string;
    };
  };
}

function getIsAdmin(req: AuthenticatedRequest): boolean {
  const role =
    req.user?.role ||
    req.session?.user?.role ||
    String(req.headers["x-user-role"] || "");
  return role === "admin";
}

export async function handleListBlogs(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const posts = await listBlogPosts({
      status,
      isAdmin: getIsAdmin(req),
    });
    return res.json({ success: true, data: posts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load blogs";
    return res.status(500).json({ success: false, message });
  }
}

export async function handleAdminListBlogs(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const posts = await listBlogPosts({
      status,
      isAdmin: true,
    });
    return res.json({ success: true, data: posts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load blogs";
    return res.status(500).json({ success: false, message });
  }
}

export async function handleGetBlogBySlug(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const slug = String(req.params.slug || "");
    const post = await getBlogPostBySlug(slug, getIsAdmin(req));
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Blog post not found" });
    }
    return res.json({ success: true, data: post });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load blog";
    return res.status(500).json({ success: false, message });
  }
}

export async function handleCreateBlog(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const post = await createBlogPost(req.body || {});
    return res.status(201).json({ success: true, data: post });
  } catch (err) {
    const e = err as Error & { code?: number; statusCode?: number };
    if (e?.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "Slug already exists" });
    }
    return res
      .status(e?.statusCode || 400)
      .json({ success: false, message: e?.message || "Failed to create blog" });
  }
}

export async function handleUpdateBlog(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const id = String(req.params.id || "");
    const post = await updateBlogPost(id, req.body || {});
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Blog post not found" });
    }
    return res.json({ success: true, data: post });
  } catch (err) {
    const e = err as Error & { code?: number };
    if (e?.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "Slug already exists" });
    }
    return res
      .status(400)
      .json({ success: false, message: e?.message || "Failed to update blog" });
  }
}

export async function handleDeleteBlog(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const id = String(req.params.id || "");
    const deleted = await deleteBlogPost(id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Blog post not found" });
    }
    return res.json({ success: true, message: "Deleted" });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete blog";
    return res.status(500).json({ success: false, message });
  }
}
