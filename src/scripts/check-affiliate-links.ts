import "dotenv/config";
import { MongoClient } from "mongodb";

async function run() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing");

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const items = await db
      .collection("products")
      .find({ productType: "affiliate" })
      .project({ name: 1, title: 1, slug: 1, affiliateUrl: 1 })
      .toArray();
    console.log(JSON.stringify(items, null, 2));
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
