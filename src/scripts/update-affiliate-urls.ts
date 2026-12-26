import "dotenv/config";
import { MongoClient } from "mongodb";

const REAL_URLS: Record<string, string> = {
  "appsumo-writesonic": "https://appsumo.8odi.net/c/5844864/3843037/7443", // Pixefy
  "appsumo-seo-suite": "https://appsumo.8odi.net/c/5844864/3843028/7443", // vidBoard
  "appsumo-brand-kit": "https://appsumo.8odi.net/c/5844864/3832096/7443", // 2PR
  "appsumo-taskflow": "https://appsumo.8odi.net/c/5844864/3832092/7443", // MagicFit
  "appsumo-apiharbor": "https://appsumo.8odi.net/c/5844864/3832088/7443", // Charla
  "appsumo-wp-speed": "https://appsumo.8odi.net/c/5844864/3765701/7443", // TubeOnAI
};

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing in server/.env");

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(dbName).collection("products");

  for (const [externalId, affiliateUrl] of Object.entries(REAL_URLS)) {
    const res = await col.updateOne(
      { externalId },
      { $set: { affiliateUrl, updatedAt: new Date() } },
    );
    console.log(externalId, "matched:", res.matchedCount);
  }

  await client.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
