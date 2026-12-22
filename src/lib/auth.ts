import { getDB } from "../config/db";
import { env } from "../config/env";

type BetterAuthInstance = any;

let authInstance: BetterAuthInstance | null = null;

export const getAuth = async (): Promise<BetterAuthInstance> => {
  if (authInstance) return authInstance;

  const [{ betterAuth }, { mongodbAdapter }] = await Promise.all([
    import("better-auth"),
    import("better-auth/adapters/mongodb"),
  ]);

  const db = getDB();

  authInstance = betterAuth({
    database: mongodbAdapter(db),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: [
      "http://localhost:3000",
      "https://pixelmart-server-wine.vercel.app",
    ],
  });

  return authInstance;
};
