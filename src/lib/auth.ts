import { getDB } from "../config/db";
import { env } from "../config/env";

const dynamicImport = new Function("specifier", "return import(specifier)");

type BetterAuthInstance = any;

let authInstance: BetterAuthInstance | null = null;

export const getAuth = async (): Promise<BetterAuthInstance> => {
  if (authInstance) return authInstance;

  const [{ betterAuth }, { mongodbAdapter }] = await Promise.all([
    dynamicImport("better-auth"),
    dynamicImport("better-auth/adapters/mongodb"),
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
      "https://pixelmart-client-gamma.vercel.app",
      env.clientUrl,
    ].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i),
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
    },
  });

  return authInstance;
};
