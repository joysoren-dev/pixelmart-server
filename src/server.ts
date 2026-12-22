import app from "./app";
import { env } from "./config/env";
import { connectDB } from "./config/db";

let isConnected = false;

const ensureDB = async () => {
  if (!isConnected) {
    await connectDB();
    isConnected = true;
  }
};

// Vercel-এ serverless হিসেবে চলার জন্য DB কানেক্ট করে app export করা
const handler = async (req: any, res: any) => {
  await ensureDB();
  return app(req, res);
};

// লোকালে run করলে আগের মতোই port-এ listen করবে
if (process.env.VERCEL !== "1") {
  ensureDB()
    .then(() => {
      app.listen(env.port, () => {
        console.log(
          `PixelMart server listening on http://localhost:${env.port}`,
        );
      });
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
      process.exit(1);
    });
}

export default handler;
