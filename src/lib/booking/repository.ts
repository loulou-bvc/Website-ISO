import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Sql } from "postgres";
import type { Vehicle, VehicleMode } from "@/lib/vehicles/types";
import { extraById } from "./catalog";
import type { Quote } from "./quote";
import type { BookingInput, Customer } from "./schema";
import { saveDocument, type DocumentKind, type UploadedDocument } from "@/lib/documents/store";

export type BookingStatus = "demande" | "attente_paiement" | "confirmee" | "annulee" | "expiree";

export type BookingRecord = {
  id: string;
  reference: string;
  vehicleId: string;
  vehicleSlug: string;
  vehicleName: string;
  mode: VehicleMode;
  serviceId: string | null;
  start: Date;
  end: Date;
  status: BookingStatus;
  pickup: string | null;
  dropoff: string | null;
  passengers: number | null;
  totalEur: number | null;
  depositEur: number | null;
  depositHoldEur: number | null;
  customer: Customer;
  extras: { id: string; qty: number; priceEur: number }[];
};

export type PlanningRow = {
  reference: string;
  vehicleSlug: string;
  vehicleName: string;
  customerName: string;
  customerPhone: string;
  mode: VehicleMode;
  start: Date;
  end: Date;
  status: BookingStatus;
  totalEur: number | null;
  source: string;
};

export type NewBooking = {
  input: BookingInput;
  customer: Customer;
  quote: Quote;
  vehicle: Vehicle;
  documents?: Partial<Record<DocumentKind, UploadedDocument>>;
};

const HOLD_MINUTES = 30;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const newReference = () => `NX-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Libère les créneaux des réservations jamais payées (plus de 30 minutes en attente). */
export async function expireStaleBookings(sql: Sql, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - HOLD_MINUTES * 60_000);
  const rows = await sql`update bookings set status = 'expiree', updated_at = ${now} where status = 'attente_paiement' and created_at < ${cutoff} returning id`;
  return rows.length;
}

export async function isAvailable(sql: Sql, vehicleId: string, start: Date, end: Date, now: Date = new Date()): Promise<boolean> {
  const cutoff = new Date(now.getTime() - HOLD_MINUTES * 60_000);
  const [{ taken }] = await sql`
    select exists (
      select 1 from bookings
      where vehicle_id = ${vehicleId}
        and (status = 'confirmee' or (status = 'attente_paiement' and created_at >= ${cutoff}))
        and period && tstzrange(${start}, ${end}, '[)')
    ) as taken`;
  return !taken;
}

/** Crée la réservation en une transaction ; la base refuse tout chevauchement (contrainte d'exclusion). */
export async function createBooking(
  sql: Sql,
  { input, customer, quote, vehicle, documents = {} }: NewBooking,
  now: Date,
): Promise<{ booking: BookingRecord; accessToken: string } | { error: "creneau_pris" }> {
  await expireStaleBookings(sql, now);
  const accessToken = randomBytes(32).toString("base64url");
  const status: BookingStatus = quote.payableOnline ? "attente_paiement" : "demande";
  const chauffeur = input.mode === "chauffeur" ? input : null;
  try {
    const reference = await sql.begin(async (tx) => {
      const [{ id: customerId }] = await tx`
        insert into customers (first_name, last_name, email, phone)
        values (${customer.firstName}, ${customer.lastName}, ${customer.email}, ${customer.phone})
        on conflict (lower(email)) do update set email = customers.email
        returning id`;
      const ref = newReference();
      const [{ id: bookingId }] = await tx`
        insert into bookings (reference, access_token_hash, vehicle_id, customer_id,
          contact_first_name, contact_last_name, contact_email, contact_phone, mode, service_id, period, status,
          pickup, dropoff, passengers, total_eur, deposit_eur, deposit_hold_eur, created_at, updated_at)
        values (${ref}, ${hashToken(accessToken)}, ${vehicle.id}, ${customerId},
          ${customer.firstName}, ${customer.lastName}, ${customer.email}, ${customer.phone}, ${input.mode}, ${chauffeur?.serviceId ?? null},
          tstzrange(${quote.start}, ${quote.end}, '[)'), ${status}, ${chauffeur?.pickup ?? null}, ${chauffeur?.dropoff ?? null},
          ${chauffeur?.passengers ?? null}, ${quote.totalEur}, ${quote.depositEur}, ${quote.depositHoldEur}, ${now}, ${now})
        returning id`;
      for (const { id, qty } of chauffeur?.extras ?? []) {
        const extra = extraById(id)!;
        await tx`insert into booking_extras (booking_id, extra_id, qty, price_eur) values (${bookingId}, ${id}, ${qty}, ${extra.priceEur})`;
      }
      for (const [kind, doc] of Object.entries(documents) as [DocumentKind, UploadedDocument][]) {
        await saveDocument(tx, bookingId, kind, doc);
      }
      return ref;
    });
    const booking = await findBookingByReference(sql, reference);
    return { booking: booking!, accessToken };
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") return { error: "creneau_pris" };
    throw e;
  }
}

type BookingRow = {
  id: string; reference: string; access_token_hash: string; vehicle_id: string; vehicle_slug: string; vehicle_name: string;
  mode: VehicleMode; service_id: string | null; start_at: Date; end_at: Date; status: BookingStatus; pickup: string | null;
  dropoff: string | null; passengers: number | null; total_eur: number | null; deposit_eur: number | null; deposit_hold_eur: number | null;
  first_name: string; last_name: string; email: string; phone: string; extras: { id: string; qty: number; priceEur: number }[];
};

export async function findBookingByReference(sql: Sql, reference: string): Promise<(BookingRecord & { accessTokenHash: string }) | null> {
  const [r] = await sql<BookingRow[]>`
    select b.id, b.reference, b.access_token_hash, b.vehicle_id, v.slug as vehicle_slug, v.brand || ' ' || v.name as vehicle_name,
      b.mode, b.service_id, lower(b.period) as start_at, upper(b.period) as end_at, b.status, b.pickup, b.dropoff, b.passengers,
      b.total_eur, b.deposit_eur, b.deposit_hold_eur, b.contact_first_name as first_name, b.contact_last_name as last_name,
      b.contact_email as email, b.contact_phone as phone,
      coalesce((select json_agg(json_build_object('id', e.extra_id, 'qty', e.qty, 'priceEur', e.price_eur) order by e.extra_id)
        from booking_extras e where e.booking_id = b.id), '[]') as extras
    from bookings b join vehicles v on v.id = b.vehicle_id
    where b.reference = ${reference}`;
  if (!r) return null;
  return {
    id: r.id, reference: r.reference, accessTokenHash: r.access_token_hash, vehicleId: r.vehicle_id, vehicleSlug: r.vehicle_slug,
    vehicleName: r.vehicle_name, mode: r.mode, serviceId: r.service_id, start: r.start_at, end: r.end_at, status: r.status,
    pickup: r.pickup, dropoff: r.dropoff, passengers: r.passengers, totalEur: r.total_eur, depositEur: r.deposit_eur,
    depositHoldEur: r.deposit_hold_eur, customer: { firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone },
    extras: r.extras,
  };
}

export async function listBookingsBetween(sql: Sql, from: Date, to: Date): Promise<PlanningRow[]> {
  const rows = await sql`
    select b.reference, v.slug as vehicle_slug, v.name as vehicle_name, b.contact_first_name || ' ' || b.contact_last_name as customer_name,
      b.contact_phone as customer_phone, b.mode, lower(b.period) as start_at, upper(b.period) as end_at, b.status, b.total_eur, b.source
    from bookings b join vehicles v on v.id = b.vehicle_id
    where b.period && tstzrange(${from}, ${to}, '[)') and b.status <> 'expiree'
    order by v.sort_order, lower(b.period)`;
  return rows.map((r) => ({
    reference: r.reference, vehicleSlug: r.vehicle_slug, vehicleName: r.vehicle_name, customerName: r.customer_name,
    customerPhone: r.customer_phone, mode: r.mode, start: r.start_at, end: r.end_at, status: r.status, totalEur: r.total_eur, source: r.source,
  }));
}
