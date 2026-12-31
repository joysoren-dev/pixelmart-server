import "dotenv/config";
import { MongoClient } from "mongodb";

async function main() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!uri) throw new Error("Missing MONGODB_URI / DATABASE_URL");

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const dbName = process.env.MONGODB_DB || process.env.DB_NAME;
    const db = dbName ? client.db(dbName) : client.db();
    const col = db.collection("products");

    const demoFilter = {
      $or: [
        { title: /Aurora SaaS UI Kit|PrintPack|Next\.js Commerce Starter/i },
        { name: /Aurora SaaS UI Kit|PrintPack|Next\.js Commerce Starter/i },
        { isDemo: true },
      ],
    };

    const matches = await col.find(demoFilter, { projection: { title: 1, name: 1, status: 1 } }).toArray();
    console.log("Matched demo products:", matches);

    if (matches.length > 0) {
      const res = await col.deleteMany(demoFilter);
      console.log("Deleted count:", res.deletedCount);
    }
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
