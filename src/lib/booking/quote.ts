import type { Vehicle } from "@/lib/vehicles/types";
import { rateFor } from "@/lib/vehicles/format";
import { extraById, serviceById } from "./catalog";
import type { BookingInput } from "./schema";
import { parisDateTime } from "./time";

export type Quote = {
  lines: { label: string; amountEur: number }[];
  totalEur: number | null;
  depositEur: number | null;
  depositHoldEur: number | null;
  payableOnline: boolean;
  start: Date;
  end: Date;
};
export type QuoteRefusal = { refused: true; reason: string };

const LEAD_MS = 2 * 3600_000;
const MAX_DAYS = 30;
const DAY_MS = 24 * 3600_000;
const SELF_HANDOVER_TIME = "10:00";

export const depositFor = (totalEur: number) => Math.ceil(totalEur * 0.3);
const refuse = (reason: string): QuoteRefusal => ({ refused: true, reason });
const eur = (n: number) => `${n.toLocaleString("fr-FR")} €`;

const TOO_LONG = "Une réservation ne peut pas dépasser 30 jours.";

function checkLead(start: Date, now: Date): QuoteRefusal | null {
  return start.getTime() < now.getTime() + LEAD_MS ? refuse("Réservez au moins 2 h à l'avance.") : null;
}

/** Devis calculé uniquement côté serveur, à partir des tarifs du véhicule et du catalogue. */
export function quoteBooking(input: BookingInput, vehicle: Vehicle, now: Date): Quote | QuoteRefusal {
  const rate = rateFor(vehicle, input.mode);
  if (!rate) return refuse(`Ce mode n'est pas proposé pour ${vehicle.brand} ${vehicle.name}.`);

  if (input.mode === "chauffeur") {
    if (rate.mode !== "chauffeur") return refuse("Tarif introuvable.");
    const service = serviceById(input.serviceId);
    if (!service) return refuse("Prestation inconnue.");
    if (input.hours < service.minHours) return refuse(`${service.label} : ${service.minHours} h minimum.`);
    if (input.passengers > vehicle.seats) return refuse(`${vehicle.seats} passagers maximum pour ce véhicule.`);
    const [date, time] = input.start.split("T");
    const start = parisDateTime(date, time);
    const end = new Date(start.getTime() + input.hours * 3600_000);
    const leadError = checkLead(start, now);
    if (leadError) return leadError;
    const lines = [{ label: `${service.label} · ${input.hours} h × ${eur(rate.priceEur)}`, amountEur: input.hours * rate.priceEur }];
    for (const { id, qty } of input.extras) {
      const extra = extraById(id);
      if (!extra) return refuse(`Option inconnue : ${id}.`);
      lines.push({ label: qty > 1 ? `${extra.label} × ${qty}` : extra.label, amountEur: extra.priceEur * qty });
    }
    const totalEur = lines.reduce((sum, l) => sum + l.amountEur, 0);
    return { lines, totalEur, depositEur: depositFor(totalEur), depositHoldEur: null, payableOnline: true, start, end };
  }

  const start = parisDateTime(input.startDate, SELF_HANDOVER_TIME);
  const end = parisDateTime(input.endDate, SELF_HANDOVER_TIME);
  if (end.getTime() < start.getTime()) return refuse("La date de retour doit être après la date de début.");
  // Jours calendaires (arrondis) : un changement d'heure ne fait ni gagner ni perdre une journée.
  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  if (days < 1) return refuse("La location dure au moins 1 jour.");
  if (days > MAX_DAYS) return refuse(TOO_LONG);
  const leadError = checkLead(start, now);
  if (leadError) return leadError;
  if (rate.unit === "sur_demande") {
    return { lines: [], totalEur: null, depositEur: null, depositHoldEur: null, payableOnline: false, start, end };
  }
  if (rate.mode !== "self") return refuse("Tarif introuvable.");
  const totalEur = days * rate.priceEur;
  return {
    lines: [{ label: `${days} jour${days > 1 ? "s" : ""} × ${eur(rate.priceEur)}`, amountEur: totalEur }],
    totalEur,
    depositEur: depositFor(totalEur),
    depositHoldEur: rate.depositHoldEur,
    payableOnline: true,
    start,
    end,
  };
}
