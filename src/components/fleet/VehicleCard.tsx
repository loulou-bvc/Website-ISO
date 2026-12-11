import Image from "next/image";
import Link from "next/link";
import { VehiclePhotoPlaceholder } from "@/components/vehicle/VehiclePhotoPlaceholder";
import type { Vehicle } from "@/lib/vehicles/types";
import { formatPriceFrom, modeLabels, vehicleModes } from "@/lib/vehicles/format";

export function VehicleCard({ vehicle, priority = false }: { vehicle: Vehicle; priority?: boolean }) {
  const photo = vehicle.photos[0];
  return (
    <Link
      href={`/flotte/${vehicle.slug}`}
      data-testid="vehicle-card"
      className="group relative block overflow-hidden rounded-sm border border-white/5 bg-graphite transition-colors duration-500 hover:border-champagne/40"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        {photo ? (
          <Image
            src={photo}
            alt={`${vehicle.brand} ${vehicle.name}`}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
          />
        ) : <VehiclePhotoPlaceholder />}
        <div className="absolute inset-0 bg-gradient-to-t from-graphite via-transparent to-transparent" />
      </div>
      <div className="space-y-3 p-6">
        <p className="text-[11px] uppercase tracking-[0.3em] text-mist">{vehicle.brand}</p>
        <h3 className="font-display text-3xl text-ivory">{vehicle.name}</h3>
        <div className="flex flex-wrap gap-2">
          {modeLabels(vehicleModes(vehicle)).map((label) => (
            <span key={label} className="rounded-full border border-champagne/30 px-3 py-1 text-[11px] text-champagne-soft">
              {label}
            </span>
          ))}
        </div>
        <p className="pt-2 text-sm text-mist">{formatPriceFrom(vehicle)}</p>
      </div>
    </Link>
  );
}
