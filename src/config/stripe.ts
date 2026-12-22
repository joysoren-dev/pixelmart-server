import Stripe from "stripe";
import { env } from "./env";

let stripeInstance: Stripe | null = null;

export const getStripe = (): Stripe => {
  if (stripeInstance) return stripeInstance;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    const err = new Error("STRIPE_SECRET_KEY is not configured") as Error & {
      statusCode?: number;
    };
    err.statusCode = 500;
    throw err;
  }

  stripeInstance = new Stripe(secretKey, {
    apiVersion: "2026-02-25.clover" as Stripe.LatestApiVersion,
  });

  return stripeInstance;
};

export const clientUrl = env.clientUrl;
