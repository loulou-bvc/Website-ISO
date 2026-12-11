"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSql } from "@/lib/db/client";
import { getPaymentProvider } from "@/lib/payments";
import { processBookingRequest } from "@/lib/booking/process";
import { quoteBooking } from "@/lib/booking/quote";
import { bookingInputSchema } from "@/lib/booking/schema";
import { getVehicle } from "@/lib/vehicles/queries";

export type BookingFormState = { error: string } | null;

export type QuotePreview =
  | { ok: true; lines: { label: string; amountEur: number }[]; totalEur: number | null; depositEur: number | null; depositHoldEur: number | null; payableOnline: boolean }
  | { ok: false; error: string };

export async function previewQuoteAction(payload: unknown): Promise<QuotePreview> {
  const parsed = bookingInputSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Informations incomplètes." };
  const vehicle = await getVehicle(parsed.data.vehicleSlug);
  if (!vehicle) return { ok: false, error: "Véhicule introuvable." };
  const quote = quoteBooking(parsed.data, vehicle, new Date());
  if ("refused" in quote) return { ok: false, error: quote.reason };
  const { lines, totalEur, depositEur, depositHoldEur, payableOnline } = quote;
  return { ok: true, lines, totalEur, depositEur, depositHoldEur, payableOnline };
}

export async function createBookingAction(_prev: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const sql = getSql();
  if (!sql) return { error: "La réservation en ligne n'est pas encore activée. Écrivez-nous sur WhatsApp." };
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Informations incomplètes." };
  }
  const documents: Record<string, { type: string; bytes: Uint8Array }> = {};
  for (const kind of ["permis", "identite"] as const) {
    const file = formData.get(kind);
    if (file instanceof File && file.size > 0) documents[kind] = { type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) };
  }
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const result = await processBookingRequest({ sql, provider: getPaymentProvider(), origin, now: new Date() }, payload, documents);
  if ("redirectTo" in result) redirect(result.redirectTo);
  return result;
}
