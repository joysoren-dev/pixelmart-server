import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import { getBlogsCollection } from "./blog.model";
import type {
  CreateBlogInput,
  IBlogPost,
  RelatedProductSummary,
  UpdateBlogInput,
} from "./blog.types";

export function slugifyBlog(text = ""): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseTags(rawTags: unknown): string[] {
  if (Array.isArray(rawTags)) {
    return rawTags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof rawTags === "string") {
    return rawTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function toObjectId(id?: string | null): ObjectId | null {
  if (!id || typeof id !== "string") return null;
  const trimmed = id.trim();
  if (!ObjectId.isValid(trimmed)) return null;
  return new ObjectId(trimmed);
}

async function getProductById(
  productId: ObjectId | null,
): Promise<RelatedProductSummary | null> {
  if (!productId) return null;

  const db = getDB();
  const doc = await db.collection("products").findOne(
    { _id: productId },
    {
      projection: {
        title: 1,
        name: 1,
        slug: 1,
        thumbnail: 1,
        imageUrl: 1,
        discountPrice: 1,
        price: 1,
        affiliateUrl: 1,
        categoryName: 1,
      },
    },
  );

  if (!doc) return null;

  return {
    _id: doc._id,
    title: doc.title as string | undefined,
    name: doc.name as string | undefined,
    slug: doc.slug as string | undefined,
    thumbnail: doc.thumbnail as string | undefined,
    imageUrl: doc.imageUrl as string | undefined,
    discountPrice: doc.discountPrice as number | undefined,
    price: doc.price as number | undefined,
    affiliateUrl: doc.affiliateUrl as string | undefined,
    categoryName: doc.categoryName as string | undefined,
  };
}

async function attachRelatedProducts(posts: IBlogPost[]) {
  const uniqueIds = Array.from(
    new Map(
      posts
        .map((p) => p.relatedProductId)
        .filter((id): id is ObjectId => id instanceof ObjectId)
        .map((id) => [id.toHexString(), id]),
    ).values(),
  );

  const productMap = new Map<string, RelatedProductSummary>();
  if (uniqueIds.length > 0) {
    const db = getDB();
    const docs = await db
      .collection("products")
      .find(
        { _id: { $in: uniqueIds } },
        {
          projection: {
            title: 1,
            name: 1,
            slug: 1,
            thumbnail: 1,
            imageUrl: 1,
            discountPrice: 1,
            price: 1,
            affiliateUrl: 1,
            categoryName: 1,
          },
        },
      )
      .toArray();

    for (const doc of docs) {
      productMap.set(doc._id.toHexString(), {
        _id: doc._id,
        title: doc.title as string | undefined,
        name: doc.name as string | undefined,
        slug: doc.slug as string | undefined,
        thumbnail: doc.thumbnail as string | undefined,
        imageUrl: doc.imageUrl as string | undefined,
        discountPrice: doc.discountPrice as number | undefined,
        price: doc.price as number | undefined,
        affiliateUrl: doc.affiliateUrl as string | undefined,
        categoryName: doc.categoryName as string | undefined,
      });
    }
  }

  return posts.map((post) => {
    const key = post.relatedProductId?.toHexString();
    return {
      ...post,
      relatedProduct: key ? productMap.get(key) || null : null,
    };
  });
}

export async function listBlogPosts(options?: {
  status?: string;
  isAdmin?: boolean;
}) {
  const collection = await getBlogsCollection();
  const status = String(options?.status || "").trim();
  const isAdmin = Boolean(options?.isAdmin);
  const filter: Record<string, unknown> = {};

  if (status === "draft" || status === "published") {
    filter.status = isAdmin ? status : "published";
  } else if (!isAdmin) {
    filter.status = "published";
  }

  const posts = await collection.find(filter).sort({ createdAt: -1 }).toArray();

  return attachRelatedProducts(posts);
}

export async function getBlogPostBySlug(slugInput: string, isAdmin = false) {
  const collection = await getBlogsCollection();
  const slug = slugifyBlog(slugInput);
  if (!slug) return null;

  const post = await collection.findOne({ slug });
  if (!post) return null;
  if (post.status !== "published" && !isAdmin) return null;

  const [enriched] = await attachRelatedProducts([post]);
  return enriched || null;
}

export async function createBlogPost(input: CreateBlogInput) {
  const collection = await getBlogsCollection();
  const title = String(input.title || "").trim();
  const slug = slugifyBlog(input.slug || title);
  const content = String(input.content ?? input.body ?? "");

  if (!title || !slug) {
    const err = new Error("Title and slug are required") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const existing = await collection.findOne(
    { slug },
    { projection: { _id: 1 } },
  );
  if (existing) {
    const err = new Error("Slug already exists") as Error & {
      statusCode?: number;
    };
    err.statusCode = 409;
    throw err;
  }

  const relatedProductId = toObjectId(input.relatedProductId);
  let coverImage = String(input.coverImage || "").trim();

  if (!coverImage && relatedProductId) {
    const prod = await getProductById(relatedProductId);
    coverImage = String(prod?.thumbnail || prod?.imageUrl || "").trim();
  }

  const now = new Date();
  const doc: IBlogPost = {
    title,
    slug,
    excerpt: String(input.excerpt || "").trim(),
    coverImage,
    content,
    status: input.status === "published" ? "published" : "draft",
    relatedProductId,
    category: String(input.category || "Reviews").trim() || "Reviews",
    tags: parseTags(input.tags),
    ctaLabel: String(input.ctaLabel || "Get Deal").trim() || "Get Deal",
    ctaUrl: String(input.ctaUrl || "").trim(),
    seoTitle: String(input.seoTitle ?? input.metaTitle ?? "").trim(),
    seoDescription: String(
      input.seoDescription ?? input.metaDescription ?? "",
    ).trim(),
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(doc);
  const created: IBlogPost = { ...doc, _id: result.insertedId };
  const [enriched] = await attachRelatedProducts([created]);
  return enriched;
}

export async function updateBlogPost(id: string, input: UpdateBlogInput) {
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const collection = await getBlogsCollection();
  const existing = await collection.findOne({ _id: objectId });
  if (!existing) return null;

  const update: Partial<IBlogPost> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) {
    update.title = String(input.title).trim();
  }

  if (input.slug !== undefined || input.title !== undefined) {
    const nextSlug = slugifyBlog(input.slug || input.title || existing.slug);
    if (nextSlug) {
      const duplicate = await collection.findOne(
        { slug: nextSlug, _id: { $ne: objectId } },
        { projection: { _id: 1 } },
      );
      if (duplicate) {
        const err = new Error("Slug already exists") as Error & {
          statusCode?: number;
        };
        err.statusCode = 409;
        throw err;
      }
      update.slug = nextSlug;
    }
  }

  if (input.excerpt !== undefined) {
    update.excerpt = String(input.excerpt).trim();
  }
  if (input.coverImage !== undefined) {
    update.coverImage = String(input.coverImage).trim();
  }
  if (input.content !== undefined || input.body !== undefined) {
    update.content = String(input.content ?? input.body ?? "");
  }
  if (input.status !== undefined) {
    update.status = input.status === "published" ? "published" : "draft";
  }
  if (input.category !== undefined) {
    update.category = String(input.category || "Reviews").trim() || "Reviews";
  }
  if (input.tags !== undefined) {
    update.tags = parseTags(input.tags);
  }
  if (input.ctaLabel !== undefined) {
    update.ctaLabel = String(input.ctaLabel || "Get Deal").trim() || "Get Deal";
  }
  if (input.ctaUrl !== undefined) {
    update.ctaUrl = String(input.ctaUrl).trim();
  }
  if (input.seoTitle !== undefined || input.metaTitle !== undefined) {
    update.seoTitle = String(input.seoTitle ?? input.metaTitle ?? "").trim();
  }
  if (
    input.seoDescription !== undefined ||
    input.metaDescription !== undefined
  ) {
    update.seoDescription = String(
      input.seoDescription ?? input.metaDescription ?? "",
    ).trim();
  }
  if (input.relatedProductId !== undefined) {
    update.relatedProductId = toObjectId(input.relatedProductId);
  }

  const nextCover =
    update.coverImage !== undefined ? update.coverImage : existing.coverImage;
  const nextProductId =
    update.relatedProductId !== undefined
      ? update.relatedProductId
      : existing.relatedProductId;

  if (!String(nextCover || "").trim() && nextProductId) {
    const prod = await getProductById(nextProductId);
    const fallbackThumb = String(
      prod?.thumbnail || prod?.imageUrl || "",
    ).trim();
    if (fallbackThumb) {
      update.coverImage = fallbackThumb;
    }
  }

  await collection.updateOne({ _id: objectId }, { $set: update });
  const updated = await collection.findOne({ _id: objectId });
  if (!updated) return null;

  const [enriched] = await attachRelatedProducts([updated]);
  return enriched;
}

export async function deleteBlogPost(id: string) {
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const collection = await getBlogsCollection();
  const result = await collection.findOneAndDelete({ _id: objectId });
  return result || null;
}
