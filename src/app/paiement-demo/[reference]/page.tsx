import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSql } from "@/lib/db/client";
import { findBookingByReference } from "@/lib/booking/repository";
import { verifyAccessToken } from "@/lib/booking/token";
import { formatParis } from "@/lib/booking/time";
import { payDemoDepositAction } from "../actions";
import { isDemoPaymentEnabled } from "@/lib/payments/confirm";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Paiement de démonstration | ${BRAND_NAME}`, robots: { index: false }, referrer: "no-referrer" };

const eur = (n: number) => `${n.toLocaleString("fr-FR")} €`;

async function DemoPayment({ params, searchParams }: PageProps<"/paiement-demo/[reference]">) {
  const { reference } = await params;
  const token = (await searchParams).t;
  const sql = getSql();
  if (!isDemoPaymentEnabled()) notFound();
  const booking = sql ? await findBookingByReference(sql, reference) : null;
  if (!booking || typeof token !== "string" || !verifyAccessToken(token, booking.accessTokenHash) || booking.depositEur === null) notFound();

  return (
    <div className="w-full max-w-md">
      <p className="rounded-sm border border-champagne/40 bg-champagne/10 px-4 py-3 text-center text-xs uppercase tracking-[0.2em] text-champagne">
        Paiement de démonstration, aucun débit
      </p>
      <h1 className="mt-8 font-display text-4xl text-ivory">Acompte de {eur(booking.depositEur)}</h1>
      <p className="mt-3 text-sm text-mist">
        {booking.vehicleName} · {formatParis(booking.start)} · réf. {booking.reference}
      </p>
      <dl className="mt-8 space-y-2 border-t border-white/10 pt-6 text-sm">
        <div className="flex justify-between"><dt className="text-mist">Total</dt><dd className="text-ivory">{eur(booking.totalEur ?? 0)}</dd></div>
        <div className="flex justify-between"><dt className="text-mist">Acompte (30 %)</dt><dd className="text-ivory">{eur(booking.depositEur)}</dd></div>
        <div className="flex justify-between"><dt className="text-mist">Solde le jour J</dt><dd className="text-ivory">{eur((booking.totalEur ?? 0) - booking.depositEur)}</dd></div>
      </dl>
      {booking.status === "attente_paiement" || booking.status === "expiree" ? (
        <form action={payDemoDepositAction} className="mt-10">
          <input type="hidden" name="reference" value={booking.reference} />
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="w-full rounded-full bg-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-ink transition hover:bg-champagne-soft">
            Payer l&apos;acompte (démo)
          </button>
        </form>
      ) : (
        <p className="mt-10 text-sm text-mist">Cette réservation est déjà réglée.</p>
      )}
    </div>
  );
}

export default function DemoPaymentPage(props: PageProps<"/paiement-demo/[reference]">) {
  return (
    <section className="flex min-h-svh items-center justify-center px-6 pb-16 pt-28">
      <Suspense fallback={null}>
        <DemoPayment {...props} />
      </Suspense>
    </section>
  );
}
