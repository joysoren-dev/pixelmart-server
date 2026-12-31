import type { Collection } from "mongodb";
import { getDB } from "../../config/db";
import type { IBlogPost } from "./blog.types";

let indexesEnsured = false;

export async function getBlogsCollection(): Promise<Collection<IBlogPost>> {
  const db = getDB();
  const collection = db.collection<IBlogPost>("blogs");

  if (!indexesEnsured) {
    await Promise.all([
      collection.createIndex({ slug: 1 }, { unique: true }),
      collection.createIndex({ status: 1, createdAt: -1 }),
      collection.createIndex({ category: 1 }),
    ]);
    indexesEnsured = true;
  }

  return collection;
}
