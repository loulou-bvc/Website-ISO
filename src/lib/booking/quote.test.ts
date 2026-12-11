import { depositFor, quoteBooking, type Quote, type QuoteRefusal } from "./quote";
import { parisDateTime } from "./time";
import { FLEET } from "@/data/fleet";
import type { BookingInput } from "./schema";

const bySlug = (s: string) => FLEET.find((v) => v.slug === s)!;
const NOW = new Date("2027-03-01T09:00:00Z");
const ok = (r: Quote | QuoteRefusal) => {
  if ("refused" in r) throw new Error(r.reason);
  return r;
};
const refusal = (r: Quote | QuoteRefusal) => ("refused" in r ? r.reason : "accepté");

const soiree = (over: Partial<Extract<BookingInput, { mode: "chauffeur" }>> = {}): BookingInput => ({
  vehicleSlug: "viano-vip-lounge", mode: "chauffeur", serviceId: "soiree", start: "2027-03-12T21:00",
  hours: 4, pickup: "12 avenue Montaigne, Paris", dropoff: "Club, Paris 8e", passengers: 6, extras: [], ...over,
});
const selfDays = (slug: string, startDate: string, endDate: string): BookingInput => ({ vehicleSlug: slug, mode: "self", startDate, endDate });

test("Viano soirée 4 h + champagne : 480 €, acompte 144 €", () => {
  const q = ok(quoteBooking(soiree({ extras: [{ id: "champagne", qty: 1 }] }), bySlug("viano-vip-lounge"), NOW));
  expect(q.totalEur).toBe(480);
  expect(q.depositEur).toBe(144);
  expect(q.depositHoldEur).toBeNull();
  expect(q.payableOnline).toBe(true);
  expect(q.lines.map((l) => l.amountEur)).toEqual([360, 120]);
  expect(q.start.toISOString()).toBe("2027-03-12T20:00:00.000Z");
  expect(q.end.toISOString()).toBe("2027-03-13T00:00:00.000Z");
});

test("Maybach sans chauffeur 3 jours : 4 200 €, acompte 1 260 €, caution 5 000 €", () => {
  const q = ok(quoteBooking(selfDays("maybach-classe-s", "2027-03-12", "2027-03-15"), bySlug("maybach-classe-s"), NOW));
  expect(q.totalEur).toBe(4200);
  expect(q.depositEur).toBe(1260);
  expect(q.depositHoldEur).toBe(5000);
});

test("Cullinan sans chauffeur : sur demande, pas de paiement en ligne", () => {
  const q = ok(quoteBooking(selfDays("rolls-royce-cullinan", "2027-03-12", "2027-03-13"), bySlug("rolls-royce-cullinan"), NOW));
  expect(q.payableOnline).toBe(false);
  expect(q.totalEur).toBeNull();
  expect(q.depositEur).toBeNull();
});

test("acompte : 30 % arrondi à l'euro supérieur", () => {
  expect(depositFor(95)).toBe(29);
  expect(depositFor(390)).toBe(117);
  expect(depositFor(1)).toBe(1);
  const q = ok(quoteBooking(soiree({ vehicleSlug: "classe-v-exclusive", serviceId: "transfert-aeroport", hours: 2, passengers: 2 }), bySlug("classe-v-exclusive"), NOW));
  expect(q.totalEur).toBe(160);
  expect(q.depositEur).toBe(48);
});

test("minimum d'heures par prestation", () => {
  expect(refusal(quoteBooking(soiree({ serviceId: "transfert-aeroport", hours: 1 }), bySlug("viano-vip-lounge"), NOW))).toMatch(/2 h minimum/);
  expect(refusal(quoteBooking(soiree({ hours: 2 }), bySlug("viano-vip-lounge"), NOW))).toMatch(/3 h minimum/);
});

test("dates incohérentes refusées", () => {
  const maybach = bySlug("maybach-classe-s");
  expect(refusal(quoteBooking(selfDays("maybach-classe-s", "2027-03-15", "2027-03-12"), maybach, NOW))).toMatch(/après la date de début/);
  expect(refusal(quoteBooking(selfDays("maybach-classe-s", "2027-03-12", "2027-03-12"), maybach, NOW))).toMatch(/au moins 1 jour/);
  expect(refusal(quoteBooking(selfDays("maybach-classe-s", "2027-02-20", "2027-02-22"), maybach, NOW))).toMatch(/2 h à l'avance/);
  expect(refusal(quoteBooking(selfDays("maybach-classe-s", "2027-03-12", "2027-04-20"), maybach, NOW))).toMatch(/30 jours/);
  expect(refusal(quoteBooking(soiree({ start: "2027-03-01T10:30" }), bySlug("viano-vip-lounge"), NOW))).toMatch(/2 h à l'avance/);
});

test("passagers au-delà des places refusés", () => {
  expect(refusal(quoteBooking(soiree({ passengers: 9 }), bySlug("viano-vip-lounge"), NOW))).toMatch(/7 passagers maximum/);
});

test("mode non proposé par le véhicule refusé", () => {
  expect(refusal(quoteBooking(selfDays("viano-vip-lounge", "2027-03-12", "2027-03-13"), bySlug("viano-vip-lounge"), NOW))).toMatch(/pas proposé/);
});

test("option inconnue refusée", () => {
  expect(refusal(quoteBooking(soiree({ extras: [{ id: "jacuzzi", qty: 1 }] }), bySlug("viano-vip-lounge"), NOW))).toMatch(/Option inconnue/);
});

test("heure de Paris, y compris au passage à l'heure d'été", () => {
  expect(parisDateTime("2027-01-15", "10:00").toISOString()).toBe("2027-01-15T09:00:00.000Z");
  expect(parisDateTime("2027-07-15", "10:00").toISOString()).toBe("2027-07-15T08:00:00.000Z");
  expect(parisDateTime("2027-03-28", "12:00").toISOString()).toBe("2027-03-28T10:00:00.000Z");
});

test("30 jours sans chauffeur acceptés même à travers le changement d'heure, 31 refusés", () => {
  const maybach = bySlug("maybach-classe-s");
  const q = ok(quoteBooking(selfDays("maybach-classe-s", "2027-10-10", "2027-11-09"), maybach, NOW));
  expect(q.totalEur).toBe(30 * 1400);
  expect(refusal(quoteBooking(selfDays("maybach-classe-s", "2027-10-10", "2027-11-10"), maybach, NOW))).toMatch(/30 jours/);
});

test("heure inexistante (passage à l'heure d'été) décalée d'une heure", () => {
  expect(parisDateTime("2027-03-28", "02:30").toISOString()).toBe("2027-03-28T01:30:00.000Z");
});
