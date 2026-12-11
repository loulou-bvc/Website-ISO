import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ADMIN_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { getSql } from "@/lib/db/client";
import { expireStaleBookings, listBookingsBetween, type BookingStatus, type PlanningRow } from "@/lib/booking/repository";
import { formatParis } from "@/lib/booking/time";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Planning | ${BRAND_NAME}`, robots: { index: false } };

const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmee: "Confirmée", attente_paiement: "Paiement en attente", demande: "Demande de devis", annulee: "Annulée", expiree: "Expirée",
};
const STATUS_STYLE: Record<BookingStatus, string> = {
  confirmee: "bg-champagne text-ink", attente_paiement: "border border-champagne/50 text-champagne-soft", demande: "border border-white/30 text-ivory",
  annulee: "text-mist line-through", expiree: "text-mist",
};
const eur = (n: number | null) => (n === null ? "Sur devis" : `${n.toLocaleString("fr-FR")} €`);
const DAYS = 14;

async function Planning() {
  await connection();
  const password = process.env.ADMIN_PASSWORD;
  const sql = getSql();
  if (!password || !sql) notFound();
  if (!verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value, password, new Date())) redirect("/admin/login");

  await expireStaleBookings(sql, new Date());
  const from = new Date();
  from.setUTCHours(0, 0, 0, 0);
  const rows = await listBookingsBetween(sql, from, new Date(from.getTime() + DAYS * 86_400_000));
  const byVehicle = rows.reduce<Record<string, PlanningRow[]>>((acc, r) => ((acc[r.vehicleName] ??= []).push(r), acc), {});

  if (!rows.length) return <p className="text-mist">Aucune réservation sur les {DAYS} prochains jours.</p>;
  return (
    <div className="space-y-12">
      {Object.entries(byVehicle).map(([vehicle, list]) => (
        <section key={vehicle}>
          <h2 className="mb-4 font-display text-3xl text-ivory">{vehicle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-[0.2em] text-mist">
                <tr><th className="py-2 pr-4">Réf.</th><th className="pr-4">Créneau</th><th className="pr-4">Client</th><th className="pr-4">Formule</th><th className="pr-4">Statut</th><th className="text-right">Montant</th></tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.reference} className="border-t border-white/10">
                    <td className="py-3 pr-4 font-mono text-xs text-champagne-soft">{r.reference}</td>
                    <td className="pr-4 text-ivory">{formatParis(r.start, { dateStyle: "medium", timeStyle: "short" })} → {formatParis(r.end, { timeStyle: "short" })}</td>
                    <td className="pr-4 text-ivory">{r.customerName}<span className="block text-xs text-mist">{r.customerPhone}</span></td>
                    <td className="pr-4 text-mist">{r.mode === "chauffeur" ? "Avec chauffeur" : "Sans chauffeur"}</td>
                    <td className="pr-4"><span className={`rounded-full px-3 py-1 text-xs ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                    <td className="text-right text-ivory">{eur(r.totalEur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

export default function PlanningPage() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Espace loueur</p>
      <h1 className="mt-3 mb-12 font-display text-5xl text-ivory">Planning des {DAYS} prochains jours</h1>
      <Suspense fallback={<p className="text-mist">Chargement…</p>}>
        <Planning />
      </Suspense>
    </section>
  );
}
