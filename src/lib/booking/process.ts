import type { Sql } from "postgres";
import { createPostgresSource } from "@/lib/vehicles/source";
import type { PaymentProvider } from "@/lib/payments/types";
import { quoteBooking } from "./quote";
import { createBooking } from "./repository";
import { bookingRequestSchema } from "./schema";
import { validateDocument, type DocumentKind, type UploadedDocument } from "@/lib/documents/store";

export type ProcessDeps = { sql: Sql; provider: PaymentProvider; origin: string; now: Date };
export type ProcessResult = { redirectTo: string } | { error: string };

export const PAYMENT_UNAVAILABLE = "Paiement indisponible pour le moment. Réessayez ou écrivez-nous sur WhatsApp.";
export const SLOT_TAKEN = "Ce créneau vient d'être réservé. Choisissez une autre date ou un autre horaire.";

/** Valide, recalcule le prix côté serveur, enregistre, puis indique où envoyer le client (paiement ou suivi). */
export const DOCUMENTS_REQUIRED = "Ajoutez votre permis de conduire et une pièce d'identité.";

export async function processBookingRequest(
  { sql, provider, origin, now }: ProcessDeps,
  payload: unknown,
  documents: Partial<Record<DocumentKind, UploadedDocument>> = {},
): Promise<ProcessResult> {
  const parsed = bookingRequestSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Informations incomplètes." };
  const { input, customer } = parsed.data;

  const vehicle = await createPostgresSource(sql).bySlug(input.vehicleSlug);
  if (!vehicle) return { error: "Véhicule introuvable." };

  const quote = quoteBooking(input, vehicle, now);
  if ("refused" in quote) return { error: quote.reason };

  // Location sans chauffeur payable en ligne : permis et pièce d'identité exigés avant toute réservation.
  const documentsRequired = input.mode === "self" && quote.payableOnline;
  if (documentsRequired) {
    if (!documents.permis || !documents.identite) return { error: DOCUMENTS_REQUIRED };
    for (const doc of [documents.permis, documents.identite]) {
      const problem = validateDocument(doc);
      if (problem) return { error: problem };
    }
  }

  // Documents enregistrés uniquement quand ils sont exigés (et donc vérifiés) ; sinon ignorés.
  const created = await createBooking(sql, { input, customer, quote, vehicle, documents: documentsRequired ? documents : {} }, now);
  if ("error" in created) return { error: SLOT_TAKEN };

  const { booking, accessToken } = created;
  if (!quote.payableOnline) return { redirectTo: `/reservation/${booking.reference}?t=${encodeURIComponent(accessToken)}` };
  try {
    const { redirectUrl } = await provider.startDeposit(booking, { accessToken, origin });
    return { redirectTo: redirectUrl };
  } catch (e) {
    // Le prestataire de paiement a échoué : on libère aussitôt le créneau plutôt que de le bloquer 30 minutes.
    console.error("Démarrage du paiement impossible", e);
    await sql`update bookings set status = 'annulee', updated_at = now() where id = ${booking.id}`;
    return { error: PAYMENT_UNAVAILABLE };
  }
}
