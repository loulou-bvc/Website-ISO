import type { Sql } from "postgres";
import { findBookingByReference } from "@/lib/booking/repository";
import { verifyAccessToken } from "@/lib/booking/token";
import type { ConfirmResult } from "./types";
import { getStripe } from "./stripe";

/**
 * Enregistre l'acompte et confirme la réservation, une seule fois (idempotent).
 * Un paiement arrivé après expiration confirme si le créneau est encore libre, sinon « créneau perdu » (remboursement manuel).
 */
export async function markDepositPaid(sql: Sql, bookingId: string, provider: "demo" | "stripe", providerRef: string): Promise<ConfirmResult> {
  try {
    return await sql.begin(async (tx) => {
      const [b] = await tx`select id, status, deposit_eur from bookings where id = ${bookingId} for update`;
      if (!b) return "introuvable" as const;
      if (b.status === "confirmee") return "deja_confirmee" as const;
      if (!["attente_paiement", "expiree"].includes(b.status) || b.deposit_eur === null) return "introuvable" as const;
      await tx`update bookings set status = 'confirmee', updated_at = now() where id = ${bookingId}`;
      await tx`insert into payments (booking_id, kind, provider, provider_ref, amount_eur)
        values (${bookingId}, 'acompte', ${provider}, ${providerRef}, ${b.deposit_eur}) on conflict (booking_id, kind) do nothing`;
      return "confirmee" as const;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") return "creneau_perdu";
    throw e;
  }
}

/** Paiement simulé : vérifie le lien privé puis confirme. Aucun débit réel. */
export async function payDemoDeposit(sql: Sql, reference: string, token: string): Promise<ConfirmResult | "jeton_invalide"> {
  // Dès que Stripe est configuré, seul un vrai paiement (webhook signé) peut confirmer une réservation.
  if (!isDemoPaymentEnabled()) return "jeton_invalide";
  const booking = await findBookingByReference(sql, reference);
  if (!booking || !verifyAccessToken(token, booking.accessTokenHash)) return "jeton_invalide";
  return markDepositPaid(sql, booking.id, "demo", `demo-${reference}`);
}

export const isDemoPaymentEnabled = () => getStripe() === null;
