import "dotenv/config";
import { MongoClient } from "mongodb";

const AFFILIATE_PRODUCTS_12 = [
  {
    externalId: "appsumo-pixefy",
    title: "Pixefy",
    description: "AI image editing and creative design suite for marketers and creators.",
    price: 49,
    category: "Design & Media",
    imageUrl: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3843037/7443",
  },
  {
    externalId: "appsumo-vidboard",
    title: "vidBoard AI",
    description: "Create AI presenter videos, tutorials, and marketing clips in minutes.",
    price: 59,
    category: "AI Tools",
    imageUrl: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3843028/7443",
  },
  {
    externalId: "appsumo-2pr",
    title: "2PR",
    description: "AI-powered LinkedIn content and personal branding workflow tool.",
    price: 49,
    category: "Marketing & SEO",
    imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3832096/7443",
  },
  {
    externalId: "appsumo-magicfit",
    title: "MagicFit",
    description: "Smart visual layout and creative resizing toolkit for digital teams.",
    price: 39,
    category: "Design & Media",
    imageUrl: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3832092/7443",
  },
  {
    externalId: "appsumo-charla",
    title: "Charla",
    description: "Live chat, customer support inbox, and automation widget for websites.",
    price: 49,
    category: "Productivity",
    imageUrl: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3832088/7443",
  },
  {
    externalId: "appsumo-tubeonai",
    title: "TubeOnAI",
    description: "Summarize YouTube videos, podcasts, and articles with AI insights.",
    price: 69,
    category: "AI Tools",
    imageUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3765701/7443",
  },
  {
    externalId: "appsumo-thrivedesk",
    title: "ThriveDesk",
    description: "Lightweight shared inbox, help center, and WordPress support desk.",
    price: 59,
    category: "WordPress & Web",
    imageUrl: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/3765696/7443",
  },
  {
    externalId: "appsumo-utobo",
    title: "Utobo Course & Community Suite",
    description: "Sell online courses, digital products, and coaching from one hub.",
    price: 79,
    category: "Productivity",
    imageUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/4112342/7443",
  },
  {
    externalId: "appsumo-bf-drop-1",
    title: "AppSumo Black Friday Drop 1",
    description: "Curated lifetime software deals from the AppSumo Black Friday lineup.",
    price: 49,
    category: "Developer Tools",
    imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/4131682/7443",
  },
  {
    externalId: "appsumo-bf-drop-2",
    title: "AppSumo Black Friday Drop 2",
    description: "Limited-time SaaS deals for founders, agencies, and marketers.",
    price: 59,
    category: "Marketing & SEO",
    imageUrl: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/4131680/7443",
  },
  {
    externalId: "appsumo-bf-drop-3",
    title: "AppSumo Black Friday Drop 3",
    description: "Featured productivity and automation tools at one-time pricing.",
    price: 69,
    category: "Productivity",
    imageUrl: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/4131677/7443",
  },
  {
    externalId: "appsumo-bf-drop-4",
    title: "AppSumo Black Friday Drop 4",
    description: "Top-rated software deals and exclusive bundles on AppSumo.",
    price: 49,
    category: "AI Tools",
    imageUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&q=80",
    affiliateUrl: "https://appsumo.8odi.net/c/5844864/4131685/7443",
  },
];

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing in server/.env");

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(dbName).collection("products");

  const removed = await col.deleteMany({ externalSource: "appsumo-seed" });
  console.log(`Removed ${removed.deletedCount} old appsumo-seed products.`);

  const now = new Date();
  for (const item of AFFILIATE_PRODUCTS_12) {
    await col.updateOne(
      { externalId: item.externalId },
      {
        $set: {
          title: item.title,
          name: item.title,
          shortDescription: item.description,
          description: item.description,
          price: item.price,
          category: item.category,
          categoryName: item.category,
          images: [item.imageUrl],
          thumbnail: item.imageUrl,
          status: "approved",
          productType: "affiliate",
          affiliateUrl: item.affiliateUrl,
          externalSource: "appsumo-impact",
          updatedAt: now,
        },
        $setOnInsert: {
          externalId: item.externalId,
          createdAt: now,
        },
      },
      { upsert: true },
    );
  }

  console.log(`Seeded ${AFFILIATE_PRODUCTS_12.length} real Impact affiliate products into '${dbName}.products'.`);
  await client.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
