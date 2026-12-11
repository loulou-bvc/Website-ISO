import { withTestDb } from "@/lib/db/test-db";
import { findBookingByReference } from "./repository";
import { processBookingRequest } from "./process";
import { demoProvider } from "@/lib/payments/demo";

const NOW = new Date("2027-03-01T09:00:00Z");
const customer = { firstName: "Inès", lastName: "Martin", email: "ines@example.com", phone: "06 12 34 56 78" };
const viano = {
  vehicleSlug: "viano-vip-lounge", mode: "chauffeur", serviceId: "soiree", start: "2027-03-12T21:00", hours: 4,
  pickup: "12 avenue Montaigne", dropoff: "Paris 8e", passengers: 6, extras: [{ id: "champagne", qty: 1 }], customer,
};
const deps = (sql: Parameters<typeof processBookingRequest>[0]["sql"]) => ({ sql, provider: demoProvider, origin: "https://noctis.test", now: NOW });

test("réservation payable : redirection vers le paiement, montant recalculé malgré un montant falsifié", async () => {
  await withTestDb(async (sql) => {
    const res = await processBookingRequest(deps(sql), { ...viano, totalEur: 1, depositEur: 1 });
    if (!("redirectTo" in res)) throw new Error(res.error);
    expect(res.redirectTo).toMatch(/^\/paiement-demo\/NX-[A-Z2-9]{6}\?t=/);
    const reference = res.redirectTo.split("/")[2].split("?")[0];
    expect(await findBookingByReference(sql, reference)).toMatchObject({ totalEur: 480, depositEur: 144 });
  });
});

test("demande sur devis : redirection vers la page de suivi, sans paiement", async () => {
  await withTestDb(async (sql) => {
    const res = await processBookingRequest(deps(sql), { vehicleSlug: "rolls-royce-cullinan", mode: "self", startDate: "2027-03-12", endDate: "2027-03-14", customer });
    if (!("redirectTo" in res)) throw new Error(res.error);
    expect(res.redirectTo).toMatch(/^\/reservation\/NX-[A-Z2-9]{6}\?t=/);
  });
});

test("règle de devis non respectée : message clair", async () => {
  await withTestDb(async (sql) => {
    expect(await processBookingRequest(deps(sql), { ...viano, hours: 1 })).toEqual({ error: "Soirée : 3 h minimum." });
  });
});

test("créneau déjà pris : message dédié", async () => {
  await withTestDb(async (sql) => {
    await processBookingRequest(deps(sql), viano);
    expect(await processBookingRequest(deps(sql), { ...viano, start: "2027-03-12T22:00" })).toEqual({
      error: "Ce créneau vient d'être réservé. Choisissez une autre date ou un autre horaire.",
    });
  });
});

test("véhicule inconnu ou données invalides", async () => {
  await withTestDb(async (sql) => {
    expect(await processBookingRequest(deps(sql), { ...viano, vehicleSlug: "xyz" })).toEqual({ error: "Véhicule introuvable." });
    expect("error" in (await processBookingRequest(deps(sql), { ...viano, customer: { ...customer, email: "x" } }))).toBe(true);
  });
});

const PDF = { type: "application/pdf", bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]) };
const g63 = { vehicleSlug: "amg-g63", mode: "self", startDate: "2027-03-12", endDate: "2027-03-14", customer };

test("location sans chauffeur payable : permis et pièce d'identité obligatoires", async () => {
  await withTestDb(async (sql) => {
    expect(await processBookingRequest(deps(sql), g63)).toEqual({ error: "Ajoutez votre permis de conduire et une pièce d'identité." });
    const res = await processBookingRequest(deps(sql), g63, { permis: PDF, identite: PDF });
    expect("redirectTo" in res).toBe(true);
    const docs = await sql`select kind from documents order by kind`;
    expect(docs.map((d) => d.kind)).toEqual(["identite", "permis"]);
  });
});

test("document invalide : aucune réservation créée", async () => {
  await withTestDb(async (sql) => {
    const res = await processBookingRequest(deps(sql), g63, { permis: { type: "image/gif", bytes: new Uint8Array([1]) }, identite: PDF });
    expect("error" in res).toBe(true);
    expect((await sql`select count(*)::int as n from bookings`)[0].n).toBe(0);
  });
});

test("prestataire de paiement indisponible : réservation annulée, créneau libéré, message clair", async () => {
  await withTestDb(async (sql) => {
    const broken = { name: "stripe" as const, startDeposit: async () => { throw new Error("expires_at must be at least 30 minutes"); } };
    const res = await processBookingRequest({ ...deps(sql), provider: broken }, viano);
    expect(res).toEqual({ error: "Paiement indisponible pour le moment. Réessayez ou écrivez-nous sur WhatsApp." });
    const [{ status }] = await sql`select status from bookings`;
    expect(status).toBe("annulee");
    expect("redirectTo" in (await processBookingRequest(deps(sql), viano))).toBe(true);
  });
});

test("documents envoyés pour une réservation qui n'en demande pas : ignorés", async () => {
  await withTestDb(async (sql) => {
    const junk = { type: "image/png", bytes: new Uint8Array([1, 2, 3]) };
    const res = await processBookingRequest(deps(sql), viano, { permis: junk, identite: junk });
    expect("redirectTo" in res).toBe(true);
    expect((await sql`select count(*)::int as n from documents`)[0].n).toBe(0);
  });
});
