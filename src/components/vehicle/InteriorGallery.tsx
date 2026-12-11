import Image from "next/image";
import type { Vehicle } from "@/lib/vehicles/types";

export function InteriorGallery({ vehicle }: { vehicle: Vehicle }) {
  const [, , interior, detail] = vehicle.photos;
  if (!interior) return null;
  return (
    <section className="space-y-2 md:space-y-4">
      <div className="relative h-[70svh] overflow-hidden">
        <Image src={interior} alt={`Intérieur ${vehicle.brand} ${vehicle.name}`} fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
        <p className="absolute bottom-10 left-5 font-display text-4xl text-ivory md:left-10 md:text-6xl">L&apos;intérieur</p>
      </div>
      {detail ? (
        <div className="relative h-[50svh] overflow-hidden">
          <Image src={detail} alt={`Détail ${vehicle.brand} ${vehicle.name}`} fill sizes="100vw" className="object-cover" />
        </div>
      ) : null}
    </section>
  );
}
