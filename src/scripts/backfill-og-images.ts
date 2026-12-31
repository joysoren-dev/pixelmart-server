import "dotenv/config";
import { MongoClient } from "mongodb";

function extractMetaImage(html: string, baseUrl: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ];

  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) {
      try {
        const resolved = new URL(match[1].trim(), baseUrl);
        if (resolved.protocol === "https:" || resolved.protocol === "http:") {
          return resolved.toString();
        }
      } catch {
        // continue
      }
    }
  }
  return null;
}

async function fetchOgImage(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PixelMartBot/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 250_000);
    return extractMetaImage(html, res.url || url);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (!uri) {
    throw new Error("MONGODB_URI or DATABASE_URL is missing in .env");
  }

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const dbName = process.env.MONGODB_DB || process.env.DB_NAME;
    const db = dbName ? client.db(dbName) : client.db();
    const col = db.collection("products");

    const products = await col
      .find({
        $or: [
          { productType: "affiliate" },
          { affiliateUrl: { $exists: true, $ne: "" } },
        ],
      })
      .toArray();

    console.log(`Found ${products.length} affiliate products.`);

    let updated = 0;
    for (const p of products) {
      const url = String(p.affiliateUrl || "").trim();
      if (!url) continue;

      console.log(`Fetching image for: ${p.title || p.name} (${url})`);
      const ogImage = await fetchOgImage(url);

      if (ogImage) {
        await col.updateOne(
          { _id: p._id },
          {
            $set: {
              imageUrl: ogImage,
              thumbnail: ogImage,
              updatedAt: new Date(),
            },
          },
        );
        console.log(`  -> Updated: ${ogImage}`);
        updated++;
      } else {
        console.log(`  -> Could not fetch og:image, skipped.`);
      }
    }

    console.log(`Done. Updated ${updated}/${products.length} products.`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
