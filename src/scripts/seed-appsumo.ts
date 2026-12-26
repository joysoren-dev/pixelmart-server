import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

interface SeedItem {
  title: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  affiliateUrl: string;
  externalId: string;
}

const FALLBACK_APPSUMO_PRODUCTS: SeedItem[] = [
  {
    title: "Writesonic AI Copy & SEO Suite (AppSumo Deal)",
    description:
      "AI marketing copy generator, blog writer, and SEO workflow for teams.",
    price: 59,
    category: "AI Tools",
    imageUrl:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/writesonic/",
    externalId: "appsumo-writesonic",
  },
  {
    title: "Rank Math / SERP Tracker Pro Bundle",
    description:
      "Keyword tracking, on-page SEO audits, and competitor SERP monitoring.",
    price: 69,
    category: "Marketing & SEO",
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/seo-suite/",
    externalId: "appsumo-seo-suite",
  },
  {
    title: "Creaitor Brand & Social Kit",
    description:
      "Batch social media creatives, resize templates, and brand kit exporter.",
    price: 49,
    category: "Design & Media",
    imageUrl:
      "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/brand-kit/",
    externalId: "appsumo-brand-kit",
  },
  {
    title: "TaskFlow Docs & SOP Workspace",
    description:
      "Client portals, SOP templates, and async project boards in one place.",
    price: 79,
    category: "Productivity",
    imageUrl:
      "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/taskflow/",
    externalId: "appsumo-taskflow",
  },
  {
    title: "APIHarbor Webhook & Mock Studio",
    description:
      "Inspect webhooks, replay payloads, and mock REST endpoints for devs.",
    price: 59,
    category: "Developer Tools",
    imageUrl:
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/apiharbor/",
    externalId: "appsumo-apiharbor",
  },
  {
    title: "WP Speed & Caching Stack",
    description:
      "Asset minification, database cleanup, and Core Web Vitals optimizer.",
    price: 49,
    category: "WordPress & Web",
    imageUrl:
      "https://images.unsplash.com/photo-1547658719-da2b51169166?w=1200&q=80",
    affiliateUrl: "https://appsumo.com/products/wp-speed/",
    externalId: "appsumo-wp-speed",
  },
];

async function fetchImpactCatalogItems(): Promise<SeedItem[]> {
  const sid = process.env.IMPACT_ACCOUNT_SID;
  const token = process.env.IMPACT_ACCESS_TOKEN;
  if (!sid || !token) return [];

  const authHeader =
    "Basic " + Buffer.from(`${sid}:${token}`).toString("base64");
  const headers = {
    Authorization: authHeader,
    Accept: "application/json",
  };

  try {
    const catalogsRes = await fetch(
      `https://api.impact.com/Mediapartners/${sid}/Catalogs`,
      { headers },
    );
    if (!catalogsRes.ok) {
      console.log(
        `Impact Catalogs returned ${catalogsRes.status}; using fallback AppSumo list.`,
      );
      return [];
    }

    const catalogsData: any = await catalogsRes.json();
    const catalogs: any[] = catalogsData?.Catalogs ?? [];
    const appsumoCatalog =
      catalogs.find((c) =>
        String(c?.Name ?? "")
          .toLowerCase()
          .includes("appsumo"),
      ) ?? catalogs[0];

    if (!appsumoCatalog?.Id) {
      console.log(
        "No Impact catalog found for account; using fallback AppSumo list.",
      );
      return [];
    }

    const itemsRes = await fetch(
      `https://api.impact.com/Mediapartners/${sid}/Catalogs/${appsumoCatalog.Id}/Items?PageSize=20`,
      { headers },
    );
    if (!itemsRes.ok) return [];

    const itemsData: any = await itemsRes.json();
    const rawItems: any[] = itemsData?.Items ?? [];

    return rawItems
      .filter((item) => item?.Name && (item?.TrackingLink || item?.Url))
      .map((item, idx) => ({
        title: String(item.Name).slice(0, 140),
        description: String(
          item.Description || "AppSumo software deal synced via Impact.",
        ).slice(0, 600),
        price: Number(item.CurrentPrice || item.OriginalPrice || 49) || 49,
        category: "AI Tools",
        imageUrl:
          item.ImageUrl ||
          "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=80",
        affiliateUrl: String(item.TrackingLink || item.Url),
        externalId: String(item.CatalogItemId || `impact-${idx}`),
      }));
  } catch (err) {
    console.log(
      "Impact API fetch error, using fallback list:",
      (err as Error).message,
    );
    return [];
  }
}

async function run() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!mongoUri) {
    throw new Error("MONGODB_URI missing in server/.env");
  }

  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = client.db(dbName);
  const productsCol = db.collection("products");

  // ১. পুরোনো ডেমো/সিড প্রোডাক্ট পরিষ্কার করো
  const deleted = await productsCol.deleteMany({
    $or: [
      { isDemo: true },
      { slug: /demo|sample|agro-fmcg-pouch/i },
      { externalSource: "appsumo-seed" },
    ],
  });
  console.log(`Removed ${deleted.deletedCount} old demo/seed products.`);

  // ২. Impact API থেকে চেষ্টা করো, না পেলে fallback AppSumo লিস্ট নাও
  const impactItems = await fetchImpactCatalogItems();
  const itemsToSeed =
    impactItems.length > 0 ? impactItems : FALLBACK_APPSUMO_PRODUCTS;

  const sellerId = process.env.SEED_SELLER_ID;
  const now = new Date();

  for (const item of itemsToSeed) {
    await productsCol.updateOne(
      { externalId: item.externalId },
      {
        $set: {
          title: item.title,
          description: item.description,
          price: item.price,
          category: item.category,
          images: [item.imageUrl],
          thumbnail: item.imageUrl,
          status: "approved",
          productType: "native",
          affiliateUrl: item.affiliateUrl,
          externalSource: "appsumo-seed",
          updatedAt: now,
          ...(sellerId && ObjectId.isValid(sellerId)
            ? { sellerId: new ObjectId(sellerId) }
            : {}),
        },
        $setOnInsert: {
          externalId: item.externalId,
          createdAt: now,
        },
      },
      { upsert: true },
    );
  }

  console.log(
    `Seeded/synced ${itemsToSeed.length} products into '${dbName}.products'.`,
  );
  await client.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
