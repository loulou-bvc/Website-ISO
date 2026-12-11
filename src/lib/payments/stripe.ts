import Stripe from "stripe";
import type { Sql } from "postgres";
import { markDepositPaid } from "./confirm";
import type { PaymentProvider } from "./types";

const HOLD_SECONDS = 30 * 60;

export function createStripeProvider(stripe: Stripe): PaymentProvider {
  return {
    name: "stripe",
    async startDeposit(booking, { accessToken, origin }) {
      const back = `${origin}/reservation/${booking.reference}?t=${accessToken}`;
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: booking.customer.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: (booking.depositEur ?? 0) * 100,
              product_data: { name: `Acompte ${booking.reference} · ${booking.vehicleName}` },
            },
          },
        ],
        metadata: { booking_id: booking.id, reference: booking.reference },
        success_url: back,
        cancel_url: `${back}&paiement=annule`,
        expires_at: Math.floor(Date.now() / 1000) + HOLD_SECONDS,
      });
      if (!session.url) throw new Error("Stripe n'a pas renvoyé d'URL de paiement");
      return { redirectUrl: session.url };
    },
  };
}

/** Webhook Stripe : signature vérifiée, puis confirmation idempotente sur checkout.session.completed payé. */
export async function handleStripeWebhook(
  rawBody: string,
  signature: string | null,
  deps: { stripe: Stripe; secret: string; sql: Sql },
): Promise<{ status: number; body: string }> {
  let event: Stripe.Event;
  try {
    event = deps.stripe.webhooks.constructEvent(rawBody, signature ?? "", deps.secret);
  } catch {
    return { status: 400, body: "Signature invalide" };
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.booking_id;
    if (session.payment_status === "paid" && bookingId) {
      const result = await markDepositPaid(deps.sql, bookingId, "stripe", session.id);
      if (result === "creneau_perdu") console.error(`Paiement ${session.id} reçu mais créneau perdu : remboursement à faire`);
    }
  }
  return { status: 200, body: "ok" };
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}
