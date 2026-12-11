"use client";

import Link from "next/link";
import { useState } from "react";
import type { Vehicle, VehicleMode } from "@/lib/vehicles/types";
import { formatRate, isPayableOnline, modeLabels, rateFor, vehicleModes } from "@/lib/vehicles/format";

// Le tarif affiché et le lien de réservation suivent le mode choisi (avec ou sans chauffeur).
export function BookingBar({ vehicle }: { vehicle: Vehicle }) {
  const modes = vehicleModes(vehicle);
  const [mode, setMode] = useState<VehicleMode>(modes[0]);
  const rate = rateFor(vehicle, mode)!;
  const href = `/reserver?vehicule=${vehicle.slug}&mode=${mode}`;
  const labels = modeLabels(modes);

  return (
    <div data-testid="booking-bar" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 md:px-10 md:py-4">
        <div className="min-w-0">
          {modes.length > 1 ? (
            <div role="group" aria-label="Formule" className="mb-1.5 flex gap-1">
              {modes.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === mode}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.15em] transition ${
                    m === mode ? "bg-ivory text-ink" : "text-mist hover:text-ivory"
                  }`}
                >
                  {labels[i]}
                </button>
              ))}
            </div>
          ) : (
            <p className="truncate text-[11px] uppercase tracking-[0.25em] text-mist">{labels[0]}</p>
          )}
          <p className="text-sm text-ivory">{formatRate(rate)}</p>
        </div>
        <Link
          href={href}
          className="shrink-0 rounded-full bg-champagne px-6 py-3 text-xs uppercase tracking-[0.2em] text-ink transition hover:bg-champagne-soft"
        >
          {isPayableOnline(rate) ? "Réserver" : "Demander un devis"}
        </Link>
      </div>
    </div>
  );
}
