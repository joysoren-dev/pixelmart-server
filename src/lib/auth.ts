import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDB } from "../config/db";
import { env } from "../config/env";

let authInstance: ReturnType<typeof betterAuth> | null = null;

export const getAuth = () => {
  if (authInstance) return authInstance;

  const db = getDB();

  authInstance = betterAuth({
    database: mongodbAdapter(db),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: ["http://localhost:3000"],
  });

  return authInstance;
};
