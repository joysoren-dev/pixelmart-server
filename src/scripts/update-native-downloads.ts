import "dotenv/config";
import { MongoClient } from "mongodb";

async function run() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) {
    throw new Error("MONGODB_URI or DATABASE_URL is missing in .env");
  }

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const result = await db.collection("products").updateMany(
      { productType: { $ne: "affiliate" } },
      {
        $set: {
          downloadUrl: "/downloads/pixelmart-demo-pack.txt",
          updatedAt: new Date(),
        },
      },
    );
    console.log("Updated native products:", result.modifiedCount);
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
