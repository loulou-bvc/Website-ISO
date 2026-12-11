import { Suspense } from "react";
import type { Metadata } from "next";
import { FleetGrid } from "@/components/fleet/FleetGrid";
import { FleetFilter } from "@/components/fleet/FleetFilter";
import { getFleet } from "@/lib/vehicles/queries";
import { filterVehiclesByMode } from "@/lib/vehicles/format";
import { BRAND_NAME } from "@/lib/brand";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";

export const metadata: Metadata = { title: `La flotte | ${BRAND_NAME}` };

type Mode = "all" | "chauffeur" | "self";
const toMode = (v: string | string[] | undefined): Mode => (v === "chauffeur" || v === "self" ? v : "all");

async function FilteredFleet({ searchParams }: { searchParams: PageProps<"/flotte">["searchParams"] }) {
  const mode = toMode((await searchParams).mode);
  const fleet = filterVehiclesByMode(await getFleet(), mode);
  return (
    <>
      <div className="mb-12"><FleetFilter active={mode} /></div>
      <FleetGrid vehicles={fleet} />
    </>
  );
}

export default function FleetPage({ searchParams }: PageProps<"/flotte">) {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-10 md:pt-40">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Catalogue</p>
      <h1 className="mt-4 mb-10 font-display text-5xl text-ivory md:text-7xl">La flotte</h1>
      <Suspense fallback={<div className="h-96" />}>
        <FilteredFleet searchParams={searchParams} />
      </Suspense>
      <WhatsAppButton />
    </section>
  );
}
