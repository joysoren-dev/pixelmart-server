import "dotenv/config";
import { MongoClient } from "mongodb";

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing in server/.env");

  const client = new MongoClient(uri);
  await client.connect();

  const res = await client
    .db(dbName)
    .collection("products")
    .updateMany(
      { externalSource: "appsumo-seed" },
      { $set: { productType: "affiliate" } },
    );

  console.log("Updated:", res.modifiedCount);
  await client.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
