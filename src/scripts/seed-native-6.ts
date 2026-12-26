import "dotenv/config";
import { MongoClient } from "mongodb";

const NATIVE_PRODUCTS_6 = [
  {
    externalId: "native-figma-ds-pro",
    name: "Figma Design System Pro",
    title: "Figma Design System Pro",
    shortDescription: "300+ responsive UI components, auto-layout grids, and dark/light tokens.",
    description: "Complete production-ready Figma design system with auto-layout components, color variables, typography scales, and reusable web app screens.",
    price: 39,
    discountPrice: 29,
    category: "UI Kits",
    categoryName: "UI Kits",
    fileType: "FIG",
    images: ["https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=1200&q=80",
  },
  {
    externalId: "native-nextjs-saas-kit",
    name: "Next.js SaaS Boilerplate Kit",
    title: "Next.js SaaS Boilerplate Kit",
    shortDescription: "Production-ready Next.js, TypeScript, Tailwind & Stripe starter codebase.",
    description: "Launch faster with pre-built auth, dashboard layout, pricing tables, webhook handlers, and MongoDB integration.",
    price: 49,
    discountPrice: 39,
    category: "Developer Tools",
    categoryName: "Developer Tools",
    fileType: "ZIP",
    images: ["https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&q=80",
  },
  {
    externalId: "native-ecommerce-icons",
    name: "E-Commerce Icon Pack (500+ SVGs)",
    title: "E-Commerce Icon Pack (500+ SVGs)",
    shortDescription: "Pixel-perfect outline and duotone vector icons for shops and dashboards.",
    description: "500+ customizable SVG and PNG icons covering checkout, shipping, payments, analytics, and user profiles.",
    price: 19,
    category: "Design & Media",
    categoryName: "Design & Media",
    fileType: "SVG",
    images: ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80",
  },
  {
    externalId: "native-social-templates",
    name: "Social Media Promo Templates",
    title: "Social Media Promo Templates",
    shortDescription: "60+ editable carousel, story, and ad banner templates for creators.",
    description: "High-converting social media templates formatted for Instagram, LinkedIn, and Facebook campaigns.",
    price: 24,
    category: "Templates",
    categoryName: "Templates",
    fileType: "FIG / PSD",
    images: ["https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1200&q=80",
  },
  {
    externalId: "native-motion-ui-bundle",
    name: "Motion UI Transition Bundle",
    title: "Motion UI Transition Bundle",
    shortDescription: "Ready-to-use Framer Motion cards, modals, and micro-interactions.",
    description: "Copy-paste React and Framer Motion snippets built for smooth product cards, page reveals, and interactive tabs.",
    price: 29,
    category: "UI Kits",
    categoryName: "UI Kits",
    fileType: "TSX",
    images: ["https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=80",
  },
  {
    externalId: "native-notion-creator-os",
    name: "Notion Creator OS Workspace",
    title: "Notion Creator OS Workspace",
    shortDescription: "All-in-one Notion dashboard for content planning, clients, and revenue.",
    description: "Structured workspace to manage project deadlines, invoices, social content calendar, and asset libraries.",
    price: 22,
    category: "Productivity",
    categoryName: "Productivity",
    fileType: "NOTION",
    images: ["https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80"],
    thumbnail: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80",
  },
];

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  const dbName = process.env.DB_NAME || "pixelmart";
  if (!uri) throw new Error("MONGODB_URI missing in server/.env");

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(dbName).collection("products");

  const now = new Date();
  for (const item of NATIVE_PRODUCTS_6) {
    await col.updateOne(
      { externalId: item.externalId },
      {
        $set: {
          ...item,
          status: "approved",
          productType: "native",
          averageRating: 4.9,
          reviewCount: 0,
          totalSales: 0,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true },
    );
  }

  console.log(`Seeded ${NATIVE_PRODUCTS_6.length} native products into '${dbName}.products'.`);
  await client.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
