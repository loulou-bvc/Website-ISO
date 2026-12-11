import { z } from "zod";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
// Refuse les dates qui n'existent pas (31 février, 25:99) au lieu de les laisser « déborder ».
const realDate = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, day));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === day;
};
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date au format AAAA-MM-JJ").refine(realDate, "Date inexistante");
const isoDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Date et heure requises")
  .refine((v) => {
    const [d, t] = v.split("T");
    const [hh, mm] = t.split(":").map(Number);
    return realDate(d) && hh < 24 && mm < 60;
  }, "Date ou heure inexistante");

export const chauffeurInputSchema = z.object({
  vehicleSlug: text(1, 80),
  mode: z.literal("chauffeur"),
  serviceId: text(1, 40),
  start: isoDateTime,
  hours: z.coerce.number().int().min(1).max(24),
  pickup: text(3, 200),
  dropoff: text(3, 200),
  passengers: z.coerce.number().int().min(1).max(20),
  extras: z
    .array(z.object({ id: text(1, 40), qty: z.coerce.number().int().min(1).max(10) }))
    .max(10)
    .refine((xs) => new Set(xs.map((x) => x.id)).size === xs.length, "Chaque option ne peut être choisie qu'une fois")
    .default([]),
});

export const selfInputSchema = z.object({
  vehicleSlug: text(1, 80),
  mode: z.literal("self"),
  startDate: isoDate,
  endDate: isoDate,
});

export const bookingInputSchema = z.discriminatedUnion("mode", [chauffeurInputSchema, selfInputSchema]);
export type BookingInput = z.infer<typeof bookingInputSchema>;

export const customerSchema = z.object({
  firstName: text(1, 80),
  lastName: text(1, 80),
  email: z.email("Adresse e-mail invalide").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s.-]{8,20}$/, "Numéro de téléphone invalide")
    .refine((p) => p.replace(/\D/g, "").length >= 8, "Numéro de téléphone invalide"),
});
export type Customer = z.infer<typeof customerSchema>;

/** Les champs inconnus (dont tout montant envoyé par le navigateur) sont écartés : le prix est recalculé côté serveur. */
export const bookingRequestSchema = z
  .looseObject({ customer: customerSchema })
  .transform((raw, ctx) => {
    const input = bookingInputSchema.safeParse(raw);
    if (!input.success) {
      for (const issue of input.error.issues) ctx.addIssue({ ...issue, code: "custom" });
      return z.NEVER;
    }
    return { input: input.data, customer: raw.customer };
  });
