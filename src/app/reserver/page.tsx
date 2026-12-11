import { Suspense } from "react";
import Link from "next/link";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { getVehicle } from "@/lib/vehicles/queries";

async function Waiting({ searchParams }: { searchParams: PageProps<"/reserver">["searchParams"] }) {
  const slug = (await searchParams).vehicule;
  const vehicle = typeof slug === "string" ? await getVehicle(slug) : null;
  const label = vehicle ? `${vehicle.brand} ${vehicle.name}` : null;
  return (
    <>
      {label ? <p className="mt-6 text-mist">Véhicule choisi : <span className="text-ivory">{label}</span></p> : null}
      <WhatsAppButton text={label ? `Bonjour, je souhaite réserver le/la ${label}.` : undefined} />
    </>
  );
}

export default function ReservePage({ searchParams }: PageProps<"/reserver">) {
  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Réservation</p>
      <h1 className="mt-4 max-w-2xl font-display text-5xl text-ivory md:text-6xl">Réservation en ligne bientôt disponible</h1>
      <Suspense fallback={null}>
        <Waiting searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 max-w-md text-sm font-light text-mist">En attendant, écrivez-nous sur WhatsApp : nous confirmons la disponibilité en quelques minutes.</p>
      <Link href="/flotte" className="mt-10 text-xs uppercase tracking-[0.25em] text-champagne hover:text-champagne-soft">Retour à la flotte</Link>
    </section>
  );
}
