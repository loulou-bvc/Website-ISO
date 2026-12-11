import type { Sql } from "postgres";
import { FLEET } from "@/data/fleet";
import { quoteBooking, type Quote } from "@/lib/booking/quote";
import { createBooking } from "@/lib/booking/repository";

export const TEST_NOW = new Date("2027-03-01T09:00:00Z");

/** Crée une réservation Viano (480 €, acompte 144 €) pour les tests de paiement. */
export async function createVianoBooking(sql: Sql, start = "2027-03-12T21:00", now = TEST_NOW) {
  const vehicle = FLEET.find((v) => v.slug === "viano-vip-lounge")!;
  const input = { vehicleSlug: vehicle.slug, mode: "chauffeur" as const, serviceId: "soiree", start, hours: 4, pickup: "Paris 16e", dropoff: "Paris 8e", passengers: 4, extras: [{ id: "champagne", qty: 1 }] };
  const quote = quoteBooking(input, vehicle, now) as Quote;
  const res = await createBooking(sql, { input, quote, vehicle, customer: { firstName: "Inès", lastName: "Martin", email: "ines@example.com", phone: "0612345678" } }, now);
  if ("error" in res) throw new Error(res.error);
  return res;
}
