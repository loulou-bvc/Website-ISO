import { getSql } from "@/lib/db/client";
import { getStripe, handleStripeWebhook } from "@/lib/payments/stripe";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sql = getSql();
  if (!stripe || !secret || !sql) return new Response("Stripe non configuré", { status: 404 });
  const { status, body } = await handleStripeWebhook(await request.text(), request.headers.get("stripe-signature"), { stripe, secret, sql });
  return new Response(body, { status });
}
