import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.types";

const getCategoriesCollection = () =>
  getDB().collection<Category>("categories");

const toSlug = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export const ensureCategoryIndexes = async () => {
  await getCategoriesCollection().createIndex({ slug: 1 }, { unique: true });
};

export const listCategories = async (includeInactive = false) => {
  const filter = includeInactive ? {} : { isActive: true };
  return getCategoriesCollection().find(filter).sort({ name: 1 }).toArray();
};

export const createCategory = async (input: CreateCategoryInput) => {
  const name = input.name.trim();
  const slug = toSlug(name);

  const existing = await getCategoriesCollection().findOne({ slug });
  if (existing) {
    const err = new Error("Category already exists") as Error & {
      statusCode?: number;
    };
    err.statusCode = 409;
    throw err;
  }

  const doc: Omit<Category, "_id"> = {
    name,
    slug,
    description: input.description?.trim() ?? "",
    isActive: input.isActive ?? true,
    createdAt: new Date(),
  };

  const result = await getCategoriesCollection().insertOne(doc as Category);
  return { _id: result.insertedId, ...doc };
};

export const updateCategory = async (
  id: string,
  input: UpdateCategoryInput,
) => {
  if (!ObjectId.isValid(id)) return null;

  const updateFields: Record<string, unknown> = {};
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    updateFields.name = trimmed;
    updateFields.slug = toSlug(trimmed);
  }
  if (input.description !== undefined) {
    updateFields.description = input.description.trim();
  }
  if (input.isActive !== undefined) {
    updateFields.isActive = input.isActive;
  }

  return getCategoriesCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as string },
    { $set: updateFields },
    { returnDocument: "after" },
  );
};

export const deleteCategory = async (id: string) => {
  if (!ObjectId.isValid(id)) return false;
  const result = await getCategoriesCollection().deleteOne({
    _id: new ObjectId(id) as unknown as string,
  });
  return result.deletedCount > 0;
};
