import { ObjectId } from "mongodb";
import { getDB } from "../../config/db";
import {
  CreateProductInput,
  Product,
  UpdateProductInput,
} from "./product.types";

const getProductsCollection = () => getDB().collection<Product>("products");

const toSlug = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export const listProducts = async () => {
  return getProductsCollection().find({}).sort({ createdAt: -1 }).toArray();
};

export const getProductById = async (id: string) => {
  if (!ObjectId.isValid(id)) return null;
  return getProductsCollection().findOne({
    _id: new ObjectId(id) as unknown as string,
  });
};

export const createProduct = async (
  input: CreateProductInput,
  userId: string,
) => {
  const now = new Date();
  const doc: Omit<Product, "_id"> = {
    title: input.title.trim(),
    slug: `${toSlug(input.title)}-${Date.now().toString(36)}`,
    description: input.description.trim(),
    price: input.price,
    stock: input.stock,
    category: input.category.trim(),
    imageUrl: input.imageUrl?.trim(),
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getProductsCollection().insertOne(doc as Product);
  return { _id: result.insertedId, ...doc };
};

export const updateProduct = async (id: string, input: UpdateProductInput) => {
  if (!ObjectId.isValid(id)) return null;

  const updateFields: Partial<Product> & { updatedAt: Date } = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updateFields.title = input.title.trim();
  if (input.description !== undefined)
    updateFields.description = input.description.trim();
  if (input.price !== undefined) updateFields.price = input.price;
  if (input.stock !== undefined) updateFields.stock = input.stock;
  if (input.category !== undefined)
    updateFields.category = input.category.trim();
  if (input.imageUrl !== undefined)
    updateFields.imageUrl = input.imageUrl.trim();

  const result = await getProductsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) as unknown as string },
    { $set: updateFields },
    { returnDocument: "after" },
  );

  return result;
};

export const deleteProduct = async (id: string) => {
  if (!ObjectId.isValid(id)) return false;
  const result = await getProductsCollection().deleteOne({
    _id: new ObjectId(id) as unknown as string,
  });
  return result.deletedCount > 0;
};
