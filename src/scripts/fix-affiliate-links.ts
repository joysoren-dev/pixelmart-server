import "dotenv/config";
import { MongoClient } from "mongodb";

const updates: Record<string, string> = {
  "Pixefy": "https://appsumo.com/search/?query=Pixefy",
  "vidBoard AI": "https://appsumo.com/search/?query=vidBoard%20AI",
  "2PR": "https://appsumo.com/search/?query=2PR",
  "MagicFit": "https://appsumo.com/search/?query=MagicFit",
  "Charla": "https://appsumo.com/search/?query=Charla",
  "TubeOnAI": "https://appsumo.com/search/?query=TubeOnAI",
  "ThriveDesk": "https://appsumo.com/search/?query=ThriveDesk",
  "Utobo Course & Community Suite": "https://appsumo.com/search/?query=Utobo",
  "AppSumo Black Friday Drop 1": "https://appsumo.com/collections/black-friday/",
  "AppSumo Black Friday Drop 2": "https://appsumo.com/collections/black-friday/",
  "AppSumo Black Friday Drop 3": "https://appsumo.com/collections/black-friday/",
  "AppSumo Black Friday Drop 4": "https://appsumo.com/collections/black-friday/",
};

async function run() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing");

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const col = db.collection("products");
    let count = 0;

    for (const [name, url] of Object.entries(updates)) {
      const res = await col.updateMany(
        { productType: "affiliate", name },
        { $set: { affiliateUrl: url, updatedAt: new Date() } },
      );
      count += res.modifiedCount;
    }

    console.log("Updated affiliate products:", count);
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
