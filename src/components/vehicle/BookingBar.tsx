import Link from "next/link";
import type { Vehicle } from "@/lib/vehicles/types";
import { formatPriceFrom } from "@/lib/vehicles/format";

export function BookingBar({ vehicle }: { vehicle: Vehicle }) {
  return (
    <div data-testid="booking-bar" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 md:px-10">
        <div className="min-w-0">
          <p className="truncate text-[11px] uppercase tracking-[0.25em] text-mist">{vehicle.brand} {vehicle.name}</p>
          <p className="text-sm text-ivory">{formatPriceFrom(vehicle)}</p>
        </div>
        <Link
          href={`/reserver?vehicule=${vehicle.slug}`}
          className="shrink-0 rounded-full bg-champagne px-7 py-3 text-xs uppercase tracking-[0.25em] text-ink transition hover:bg-champagne-soft"
        >
          Réserver
        </Link>
      </div>
    </div>
  );
}
