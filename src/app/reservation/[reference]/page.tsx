import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSql } from "@/lib/db/client";
import { findBookingByReference, type BookingStatus } from "@/lib/booking/repository";
import { verifyAccessToken } from "@/lib/booking/token";
import { formatParis } from "@/lib/booking/time";
import { serviceById, extraById } from "@/lib/booking/catalog";
import { isDemoPaymentEnabled } from "@/lib/payments/confirm";
import { BRAND_NAME } from "@/lib/brand";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";

export const metadata: Metadata = { title: `Votre réservation | ${BRAND_NAME}`, robots: { index: false }, referrer: "no-referrer" };

const STATUS: Record<BookingStatus, { label: string; text: string }> = {
  confirmee: { label: "Confirmée", text: "Votre acompte est réglé. Nous vous recontactons la veille pour les derniers détails." },
  attente_paiement: { label: "En attente de paiement", text: "Le créneau est retenu 30 minutes, le temps de régler l'acompte." },
  demande: { label: "Demande envoyée", text: "Le loueur étudie votre demande et vous répond avec un devis." },
  expiree: { label: "Expirée", text: "L'acompte n'a pas été réglé à temps. Le créneau a été libéré." },
  annulee: { label: "Annulée", text: "Cette réservation a été annulée." },
};
const eur = (n: number) => `${n.toLocaleString("fr-FR")} €`;

async function Tracking({ params, searchParams }: PageProps<"/reservation/[reference]">) {
  const { reference } = await params;
  const { t: token, paiement } = await searchParams;
  const sql = getSql();
  const booking = sql ? await findBookingByReference(sql, reference) : null;
  if (!booking || typeof token !== "string" || !verifyAccessToken(token, booking.accessTokenHash)) notFound();
  // Retour de Stripe avant l'arrivée du webhook : le paiement est reçu, la confirmation suit.
  const status =
    booking.status === "attente_paiement" && paiement === "ok"
      ? { label: "Paiement reçu", text: "Votre acompte est en cours de confirmation. Actualisez la page dans quelques instants." }
      : STATUS[booking.status];
  const service = booking.serviceId ? serviceById(booking.serviceId) : null;

  return (
    <div className="w-full max-w-xl">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Réservation {booking.reference}</p>
      <h1 className="mt-4 font-display text-5xl text-ivory"><span data-testid="booking-status">{status.label}</span></h1>
      <p className="mt-4 text-sm font-light text-mist">{status.text}</p>
      {paiement === "annule" && booking.status === "attente_paiement" ? (
        <p className="mt-4 rounded-sm border border-champagne/40 bg-champagne/10 px-4 py-3 text-sm text-ivory">Paiement annulé : aucun montant n&apos;a été débité.</p>
      ) : null}
      <dl className="mt-10 space-y-3 border-t border-white/10 pt-6 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-mist">Véhicule</dt><dd className="text-right text-ivory">{booking.vehicleName}{booking.mode === "chauffeur" ? " avec chauffeur" : ""}</dd></div>
        {service ? <div className="flex justify-between gap-4"><dt className="text-mist">Prestation</dt><dd className="text-right text-ivory">{service.label}</dd></div> : null}
        <div className="flex justify-between gap-4"><dt className="text-mist">Début</dt><dd className="text-right text-ivory">{formatParis(booking.start)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-mist">Fin</dt><dd className="text-right text-ivory">{formatParis(booking.end)}</dd></div>
        {booking.pickup ? <div className="flex justify-between gap-4"><dt className="text-mist">Départ</dt><dd className="text-right text-ivory">{booking.pickup}</dd></div> : null}
        {booking.extras.length ? <div className="flex justify-between gap-4"><dt className="text-mist">Options</dt><dd className="text-right text-ivory">{booking.extras.map((e) => extraById(e.id)?.label ?? e.id).join(", ")}</dd></div> : null}
        {booking.totalEur !== null ? <div className="flex justify-between gap-4"><dt className="text-mist">Total</dt><dd className="text-ivory">{eur(booking.totalEur)}</dd></div> : null}
        {booking.depositEur !== null ? <div className="flex justify-between gap-4"><dt className="text-mist">Acompte</dt><dd className="text-ivory">{eur(booking.depositEur)}{booking.status === "confirmee" ? " · réglé" : ""}</dd></div> : null}
        {booking.depositHoldEur ? <div className="flex justify-between gap-4"><dt className="text-mist">Caution</dt><dd className="text-ivory">{eur(booking.depositHoldEur)} bloqués à la remise des clés</dd></div> : null}
      </dl>
      {booking.status === "attente_paiement" && isDemoPaymentEnabled() ? (
        <Link href={`/paiement-demo/${booking.reference}?t=${encodeURIComponent(token)}`} className="mt-10 inline-block rounded-full bg-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-ink">Régler l&apos;acompte</Link>
      ) : null}
      <WhatsAppButton text={`Bonjour, au sujet de ma réservation ${booking.reference}.`} />
    </div>
  );
}

export default function TrackingPage(props: PageProps<"/reservation/[reference]">) {
  return (
    <section className="flex min-h-svh items-start justify-center px-6 pb-16 pt-28 md:pt-36">
      <Suspense fallback={null}>
        <Tracking {...props} />
      </Suspense>
    </section>
  );
}
