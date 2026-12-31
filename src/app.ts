import express from "express";
import cors from "cors";
import { getAuth } from "./lib/auth";
import { env } from "./config/env";
import adminRoutes from "./modules/admin/admin.routes";
import aiRoutes from "./modules/ai/ai.routes";
import blogRoutes from "./modules/blogs/blog.routes";
import categoryRoutes from "./modules/categories/category.routes";
import couponRoutes from "./modules/coupons/coupon.routes";
import orderRoutes from "./modules/orders/order.routes";
import paymentRoutes from "./modules/payments/payment.routes";
import productRoutes from "./modules/products/product.routes";
import reviewRoutes from "./modules/reviews/review.routes";
import userRoutes from "./modules/users/user.routes";
import { errorHandler } from "./middlewares/errorHandler";

const dynamicImport = new Function("specifier", "return import(specifier)");

const app = express();

const allowedOrigins = [
  env.clientUrl,
  "https://pixelmart-client-gamma.vercel.app",
  "http://localhost:3000",
].filter(Boolean);

const corsOptions: cors.CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));

app.all("/api/auth/{*splat}", async (req, res, next) => {
  try {
    const auth = await getAuth();
    const { toNodeHandler } = await dynamicImport("better-auth/node");
    return await toNodeHandler(auth)(req, res);
  } catch (error) {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }
    next(error);
  }
});

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "PixelMart API is healthy" });
});

app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/products", productRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);

app.use(errorHandler);

export default app;
