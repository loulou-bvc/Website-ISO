import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VehicleViewer } from "@/components/vehicle/VehicleViewer";
import { ScrollStory } from "@/components/vehicle/ScrollStory";
import { InteriorGallery } from "@/components/vehicle/InteriorGallery";
import { KeySpecs } from "@/components/vehicle/KeySpecs";
import { BookingBar } from "@/components/vehicle/BookingBar";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { getFleet, getVehicle } from "@/lib/vehicles/queries";
import { modeLabels } from "@/lib/vehicles/format";
import { BRAND_NAME } from "@/lib/brand";

export async function generateStaticParams() {
  return (await getFleet()).map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: PageProps<"/flotte/[slug]">): Promise<Metadata> {
  const vehicle = await getVehicle((await params).slug);
  return { title: vehicle ? `${vehicle.brand} ${vehicle.name} | ${BRAND_NAME}` : `Véhicule introuvable | ${BRAND_NAME}` };
}

export default async function VehiclePage({ params }: PageProps<"/flotte/[slug]">) {
  const vehicle = await getVehicle((await params).slug);
  if (!vehicle) notFound();
  return (
    <>
      <section className="relative h-svh w-full">
        <VehicleViewer vehicle={vehicle} />
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-ink/80 to-transparent px-5 pb-16 pt-24 md:px-10 md:pt-28">
          <div className="mx-auto max-w-7xl">
            <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">{vehicle.brand}</p>
            <h1 className="mt-3 font-display text-5xl leading-none text-ivory md:text-8xl">{vehicle.name}</h1>
            <p className="mt-4 max-w-md text-sm font-light text-mist md:text-base">{vehicle.tagline}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {modeLabels(vehicle.modes).map((label) => (
                <span key={label} className="rounded-full border border-champagne/40 px-3 py-1 text-[11px] text-champagne-soft">{label}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
      <ScrollStory vehicle={vehicle} />
      <InteriorGallery vehicle={vehicle} />
      <KeySpecs vehicle={vehicle} />
      <div className="h-24" />
      <BookingBar vehicle={vehicle} />
      <WhatsAppButton aboveBar text={`Bonjour, je souhaite des informations sur : ${vehicle.brand} ${vehicle.name}.`} />
    </>
  );
}
