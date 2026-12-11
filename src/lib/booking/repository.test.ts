import type { Sql } from "postgres";
import { withTestDb } from "@/lib/db/test-db";
import { FLEET } from "@/data/fleet";
import { quoteBooking, type Quote } from "./quote";
import type { BookingInput, Customer } from "./schema";
import { createBooking, expireStaleBookings, findBookingByReference, isAvailable, listBookingsBetween } from "./repository";

const NOW = new Date("2027-03-01T09:00:00Z");
const customer: Customer = { firstName: "Inès", lastName: "Martin", email: "ines@example.com", phone: "0612345678" };
const vehicle = (slug: string) => FLEET.find((v) => v.slug === slug)!;

function prepare(input: BookingInput) {
  const v = vehicle(input.vehicleSlug);
  const quote = quoteBooking(input, v, NOW);
  if ("refused" in quote) throw new Error(quote.reason);
  return { input, customer, quote: quote as Quote, vehicle: v };
}
const viano = (start: string, hours = 4) =>
  prepare({ vehicleSlug: "viano-vip-lounge", mode: "chauffeur", serviceId: "soiree", start, hours, pickup: "Paris 16e", dropoff: "Paris 8e", passengers: 4, extras: [{ id: "champagne", qty: 1 }] });
const classeV = (start: string) =>
  prepare({ vehicleSlug: "classe-v-exclusive", mode: "chauffeur", serviceId: "soiree", start, hours: 4, pickup: "Paris 16e", dropoff: "Paris 8e", passengers: 4, extras: [] });

const create = (sql: Sql, data: ReturnType<typeof prepare>) => createBooking(sql, data, NOW);

test("création puis relecture par référence", async () => {
  await withTestDb(async (sql) => {
    const res = await create(sql, viano("2027-03-12T21:00"));
    if ("error" in res) throw new Error(res.error);
    expect(res.booking.reference).toMatch(/^NX-[A-Z2-9]{6}$/);
    expect(res.accessToken.length).toBeGreaterThanOrEqual(43);
    const found = await findBookingByReference(sql, res.booking.reference);
    expect(found).toMatchObject({ status: "attente_paiement", totalEur: 480, depositEur: 144, mode: "chauffeur", vehicleSlug: "viano-vip-lounge" });
    expect(found?.extras).toEqual([{ id: "champagne", qty: 1, priceEur: 120 }]);
    expect(found?.customer.email).toBe("ines@example.com");
    expect(found?.accessTokenHash).not.toContain(res.accessToken);
  });
});

test("chevauchement sur le même véhicule refusé, autre véhicule accepté", async () => {
  await withTestDb(async (sql) => {
    expect("booking" in (await create(sql, viano("2027-03-12T21:00")))).toBe(true);
    expect(await create(sql, viano("2027-03-12T23:00"))).toEqual({ error: "creneau_pris" });
    expect("booking" in (await create(sql, classeV("2027-03-12T23:00")))).toBe(true);
    expect("booking" in (await create(sql, viano("2027-03-13T01:00")))).toBe(true);
  });
});

test("deux réservations simultanées du même créneau : une seule réussit", async () => {
  await withTestDb(async (sql) => {
    const results = await Promise.all([create(sql, viano("2027-03-12T21:00")), create(sql, viano("2027-03-12T22:00"))]);
    expect(results.filter((r) => "booking" in r)).toHaveLength(1);
    expect(results.filter((r) => "error" in r)).toEqual([{ error: "creneau_pris" }]);
  });
});

test("une réservation non payée expire après 30 minutes et libère le créneau", async () => {
  await withTestDb(async (sql) => {
    await create(sql, viano("2027-03-12T21:00"));
    await expireStaleBookings(sql, new Date(NOW.getTime() + 31 * 60_000));
    const [{ status }] = await sql`select status from bookings`;
    expect(status).toBe("expiree");
    const later = await createBooking(sql, viano("2027-03-12T21:00"), new Date(NOW.getTime() + 31 * 60_000));
    expect("booking" in later).toBe(true);
  });
});

test("une demande sur devis ne bloque pas le créneau", async () => {
  await withTestDb(async (sql) => {
    const demande = await create(sql, prepare({ vehicleSlug: "rolls-royce-cullinan", mode: "self", startDate: "2027-03-12", endDate: "2027-03-14" }));
    if ("error" in demande) throw new Error(demande.error);
    expect(demande.booking.status).toBe("demande");
    expect(demande.booking.totalEur).toBeNull();
  });
});

test("le planning liste les réservations de la période avec véhicule et client", async () => {
  await withTestDb(async (sql) => {
    await create(sql, viano("2027-03-12T21:00"));
    await create(sql, classeV("2027-04-20T21:00"));
    const rows = await listBookingsBetween(sql, new Date("2027-03-10T00:00:00Z"), new Date("2027-03-20T00:00:00Z"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ vehicleName: "Viano VIP Lounge", customerName: "Inès Martin", status: "attente_paiement", totalEur: 480 });
  });
});

test("un autre visiteur avec le même e-mail ne modifie pas les coordonnées d'une réservation existante", async () => {
  await withTestDb(async (sql) => {
    const first = await create(sql, viano("2027-03-12T21:00"));
    if ("error" in first) throw new Error(first.error);
    const intrus = { ...viano("2027-03-20T21:00"), customer: { firstName: "Faux", lastName: "Nom", email: "INES@example.com", phone: "0700000000" } };
    expect("booking" in (await create(sql, intrus))).toBe(true);
    const found = await findBookingByReference(sql, first.booking.reference);
    expect(found?.customer).toEqual(customer);
    const [row] = await listBookingsBetween(sql, new Date("2027-03-12T00:00:00Z"), new Date("2027-03-13T12:00:00Z"));
    expect(row.customerPhone).toBe("0612345678");
  });
});

test("une demande sur devis laisse le créneau réservable", async () => {
  await withTestDb(async (sql) => {
    await create(sql, prepare({ vehicleSlug: "rolls-royce-cullinan", mode: "self", startDate: "2027-03-12", endDate: "2027-03-14" }));
    const sameDates = prepare({ vehicleSlug: "rolls-royce-cullinan", mode: "chauffeur", serviceId: "soiree", start: "2027-03-13T21:00", hours: 4, pickup: "Paris 16e", dropoff: "Paris 8e", passengers: 4, extras: [] });
    expect("booking" in (await create(sql, sameDates))).toBe(true);
  });
});

test("isAvailable ignore les réservations non payées depuis plus de 30 minutes", async () => {
  await withTestDb(async (sql) => {
    await create(sql, viano("2027-03-12T21:00"));
    const id = vehicle("viano-vip-lounge").id;
    const start = new Date("2027-03-12T21:00:00Z"), end = new Date("2027-03-12T22:00:00Z");
    expect(await isAvailable(sql, id, start, end, NOW)).toBe(false);
    expect(await isAvailable(sql, id, start, end, new Date(NOW.getTime() + 31 * 60_000))).toBe(true);
  });
});
