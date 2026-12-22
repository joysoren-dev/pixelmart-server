import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDB } from "../config/db";
import { env } from "../config/env";

type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;

const createBetterAuthInstance = () => {
  const db = getDB();

  return betterAuth({
    database: mongodbAdapter(db),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: ["http://localhost:3000"],
  });
};

let authInstance: BetterAuthInstance | null = null;

export const getAuth = (): BetterAuthInstance => {
  if (authInstance) return authInstance;
  authInstance = createBetterAuthInstance();
  return authInstance;
};
