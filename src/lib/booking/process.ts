import type { Sql } from "postgres";
import { createPostgresSource } from "@/lib/vehicles/source";
import type { PaymentProvider } from "@/lib/payments/types";
import { quoteBooking } from "./quote";
import { createBooking } from "./repository";
import { bookingRequestSchema } from "./schema";

export type ProcessDeps = { sql: Sql; provider: PaymentProvider; origin: string; now: Date };
export type ProcessResult = { redirectTo: string } | { error: string };

export const SLOT_TAKEN = "Ce créneau vient d'être réservé. Choisissez une autre date ou un autre horaire.";

/** Valide, recalcule le prix côté serveur, enregistre, puis indique où envoyer le client (paiement ou suivi). */
export async function processBookingRequest({ sql, provider, origin, now }: ProcessDeps, payload: unknown): Promise<ProcessResult> {
  const parsed = bookingRequestSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Informations incomplètes." };
  const { input, customer } = parsed.data;

  const vehicle = await createPostgresSource(sql).bySlug(input.vehicleSlug);
  if (!vehicle) return { error: "Véhicule introuvable." };

  const quote = quoteBooking(input, vehicle, now);
  if ("refused" in quote) return { error: quote.reason };

  const created = await createBooking(sql, { input, customer, quote, vehicle }, now);
  if ("error" in created) return { error: SLOT_TAKEN };

  const { booking, accessToken } = created;
  if (!quote.payableOnline) return { redirectTo: `/reservation/${booking.reference}?t=${encodeURIComponent(accessToken)}` };
  const { redirectUrl } = await provider.startDeposit(booking, { accessToken, origin });
  return { redirectTo: redirectUrl };
}
