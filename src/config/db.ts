import { MongoClient, Db } from "mongodb";
import { env } from "./env";

let client: MongoClient | null = null;
let dbInstance: Db | null = null;

export const connectDB = async (): Promise<Db> => {
  if (dbInstance) {
    return dbInstance;
  }

  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is missing in environment variables.");
  }

  client = new MongoClient(env.mongodbUri);
  await client.connect();

  dbInstance = client.db(env.dbName);
  console.log(`Connected to MongoDB database: ${env.dbName}`);

  return dbInstance;
};

export const getDB = (): Db => {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return dbInstance;
};
