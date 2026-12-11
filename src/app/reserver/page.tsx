import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { BookingForm } from "@/components/booking/BookingForm";
import { EXTRAS, SERVICES } from "@/lib/booking/catalog";
import { getSql } from "@/lib/db/client";
import { getVehicle } from "@/lib/vehicles/queries";
import { vehicleModes } from "@/lib/vehicles/format";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Réserver | ${BRAND_NAME}`, robots: { index: false } };

async function Reserve({ searchParams }: { searchParams: PageProps<"/reserver">["searchParams"] }) {
  const { vehicule, mode } = await searchParams;
  const vehicle = typeof vehicule === "string" ? await getVehicle(vehicule) : null;
  const label = vehicle ? `${vehicle.brand} ${vehicle.name}` : null;

  if (!getSql() || !vehicle) {
    return (
      <div className="flex flex-col items-center text-center">
        <h1 className="max-w-2xl font-display text-5xl text-ivory md:text-6xl">
          {vehicle ? "Réservation en ligne bientôt disponible" : "Choisissez votre véhicule"}
        </h1>
        {label ? <p className="mt-6 text-mist">Véhicule choisi : <span className="text-ivory">{label}</span></p> : null}
        <p className="mt-6 max-w-md text-sm font-light text-mist">Écrivez-nous sur WhatsApp : nous confirmons la disponibilité en quelques minutes.</p>
        <Link href="/flotte" className="mt-10 text-xs uppercase tracking-[0.25em] text-champagne hover:text-champagne-soft">Voir la flotte</Link>
        <WhatsAppButton text={label ? `Bonjour, je souhaite réserver : ${label}.` : undefined} />
      </div>
    );
  }

  const modes = vehicleModes(vehicle);
  const initialMode = modes.find((m) => m === mode) ?? modes[0];
  return (
    <>
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">{vehicle.brand}</p>
      <h1 className="mt-3 mb-10 font-display text-5xl text-ivory">Réserver la {vehicle.name}</h1>
      <BookingForm vehicle={vehicle} services={SERVICES} extras={EXTRAS} initialMode={initialMode} />
    </>
  );
}

export default function ReservePage({ searchParams }: PageProps<"/reserver">) {
  return (
    <section className="mx-auto min-h-svh max-w-2xl px-5 pt-28 md:pt-36">
      <Suspense fallback={null}>
        <Reserve searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
