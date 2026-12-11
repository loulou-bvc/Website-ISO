"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Vehicle } from "@/lib/vehicles/types";
import { VehiclePhotoPlaceholder } from "./VehiclePhotoPlaceholder";

const frameSrc = (slug: string, i: number) => `/sequences/${slug}/${String(i + 1).padStart(4, "0")}.webp`;

export function ImageFallback({ vehicle }: { vehicle: Vehicle }) {
  const frames = vehicle.sequenceFrames;
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; index: number } | null>(null);
  const count = frames ?? vehicle.photos.length;
  const src = frames ? frameSrc(vehicle.slug, index) : vehicle.photos[index] ?? vehicle.photos[0];

  if (!src) {
    return (
      <div data-testid="viewer-fallback" className="relative h-full w-full">
        <VehiclePhotoPlaceholder />
      </div>
    );
  }

  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, index };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current || !frames) return;
    const delta = Math.round((e.clientX - start.current.x) / 12);
    setIndex(((start.current.index - delta) % count + count) % count);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (start.current && !frames) {
      const dx = e.clientX - start.current.x;
      if (Math.abs(dx) > 40) setIndex((i) => (i + (dx < 0 ? 1 : -1) + count) % count);
    }
    start.current = null;
  };

  return (
    <div
      data-testid="viewer-fallback"
      className="relative h-full w-full touch-pan-y select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (start.current = null)}
    >
      <Image src={src} alt={`${vehicle.brand} ${vehicle.name}`} fill priority sizes="100vw" className="object-cover" draggable={false} />
      {!frames && count > 1 ? (
        <div className="absolute inset-x-0 bottom-28 z-30 flex justify-center gap-1">
          {vehicle.photos.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-label={`Photo ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="flex h-11 items-center px-1.5"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-champagne" : "w-3 bg-white/30"}`} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
