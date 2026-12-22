import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { getAuth } from "./lib/auth";
import productRoutes from "./modules/products/product.routes";
import { errorHandler } from "./middlewares/errorHandler";

const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  }),
);

app.all("/api/auth/{*splat}", (req, res, next) => {
  const auth = getAuth();
  return toNodeHandler(auth)(req, res).catch(next);
});

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "PixelMart API is healthy" });
});

app.use("/api/products", productRoutes);
app.use(errorHandler);

export default app;
