import { demoProvider } from "./demo";
import { createStripeProvider, getStripe } from "./stripe";
import type { PaymentProvider } from "./types";

/** Stripe (mode test ou réel selon la clé) si STRIPE_SECRET_KEY est défini, sinon paiement de démonstration. */
export function getPaymentProvider(): PaymentProvider {
  const stripe = getStripe();
  return stripe ? createStripeProvider(stripe) : demoProvider;
}
