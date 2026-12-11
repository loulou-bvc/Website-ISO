import Stripe from "stripe";
import type { Sql } from "postgres";
import type { PaymentProvider } from "./types";

// Stripe exige une expiration d'au moins 30 minutes après la création de la session : on garde 2 minutes de marge.
const SESSION_SECONDS = 32 * 60;

export function createStripeProvider(stripe: Stripe): PaymentProvider {
  return {
    name: "stripe",
    async startDeposit(booking, { accessToken, origin }) {
      const back = `${origin}/reservation/${booking.reference}?t=${accessToken}`;
      const success = `${back}&paiement=ok`;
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
        success_url: success,
        cancel_url: `${back}&paiement=annule`,
        expires_at: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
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
    const [booking] = bookingId ? await deps.sql`select deposit_eur from bookings where id = ${bookingId}` : [];
    const amountOk = booking && session.amount_total === booking.deposit_eur * 100 && session.currency === "eur";
    if (session.payment_status === "paid" && bookingId && amountOk) {
      const { markDepositPaid } = await import("./confirm");
      const result = await markDepositPaid(deps.sql, bookingId, "stripe", session.id);
      if (result === "creneau_perdu" || result === "introuvable") {
        console.error(`Paiement ${session.id} reçu mais réservation non confirmée (${result}) : remboursement à faire`);
      }
    } else if (session.payment_status === "paid") {
      console.error(`Paiement ${session.id} ignoré : montant, devise ou réservation inattendus`);
    }
  }
  return { status: 200, body: "ok" };
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}
