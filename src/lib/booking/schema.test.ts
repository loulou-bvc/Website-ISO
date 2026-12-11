import { bookingRequestSchema } from "./schema";

const base = {
  vehicleSlug: "viano-vip-lounge", mode: "chauffeur", serviceId: "soiree", start: "2027-03-12T21:00", hours: "4",
  pickup: "12 avenue Montaigne", dropoff: "Paris 8e", passengers: "6", extras: [],
  customer: { firstName: "Inès", lastName: "Martin", email: "ines@example.com", phone: "06 12 34 56 78" },
};

test("convertit les champs de formulaire et ignore un montant envoyé par le client", () => {
  const r = bookingRequestSchema.safeParse({ ...base, totalEur: 1, depositEur: 1 });
  expect(r.success).toBe(true);
  if (r.success) {
    expect(r.data.input).toMatchObject({ hours: 4, passengers: 6 });
    expect("totalEur" in r.data.input).toBe(false);
  }
});

test("email et téléphone obligatoires et valides", () => {
  expect(bookingRequestSchema.safeParse({ ...base, customer: { ...base.customer, email: "pas-un-email" } }).success).toBe(false);
  expect(bookingRequestSchema.safeParse({ ...base, customer: { ...base.customer, phone: "12" } }).success).toBe(false);
});

test("sans chauffeur : dates au format AAAA-MM-JJ", () => {
  const r = bookingRequestSchema.safeParse({ vehicleSlug: "amg-g63", mode: "self", startDate: "12/03/2027", endDate: "2027-03-14", customer: base.customer });
  expect(r.success).toBe(false);
});

test("une même option en double est refusée", () => {
  const r = bookingRequestSchema.safeParse({ ...base, extras: [{ id: "champagne", qty: 1 }, { id: "champagne", qty: 1 }] });
  expect(r.success).toBe(false);
});

test("dates impossibles refusées", () => {
  expect(bookingRequestSchema.safeParse({ ...base, start: "2027-02-31T21:00" }).success).toBe(false);
  expect(bookingRequestSchema.safeParse({ ...base, start: "2027-03-12T25:99" }).success).toBe(false);
  expect(bookingRequestSchema.safeParse({ vehicleSlug: "amg-g63", mode: "self", startDate: "2027-02-30", endDate: "2027-03-02", customer: base.customer }).success).toBe(false);
});

test("un téléphone doit contenir au moins 8 chiffres", () => {
  expect(bookingRequestSchema.safeParse({ ...base, customer: { ...base.customer, phone: "--------" } }).success).toBe(false);
});
