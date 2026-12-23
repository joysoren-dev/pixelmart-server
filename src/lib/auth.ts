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
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "buyer",
          input: false,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        prompt: "select_account",
        allowDangerousEmailAccountLinking: true,
      },
    },
    trustedOrigins: [
      "http://localhost:3000",
      "https://pixelmart-server-wine.vercel.app",
      "https://pixelmart-client-gamma.vercel.app",
      env.clientUrl,
    ].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i),
    advanced: {
      useSecureCookies: true,
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
        path: "/",
      },
    },
  });

  return authInstance;
};
