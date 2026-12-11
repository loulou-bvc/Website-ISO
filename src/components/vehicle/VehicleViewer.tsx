"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import type { Vehicle } from "@/lib/vehicles/types";
import { useDeviceCapabilities } from "@/lib/device/use-device-capabilities";
import { shouldUse3D } from "@/lib/device/should-use-3d";
import { ImageFallback } from "./ImageFallback";
import { VehiclePhotoPlaceholder } from "./VehiclePhotoPlaceholder";
import { ViewerErrorBoundary } from "./ViewerErrorBoundary";

function Poster({ vehicle }: { vehicle: Vehicle }) {
  const photo = vehicle.photos[0];
  return (
    <div data-testid="viewer-poster" className="absolute inset-0">
      {photo ? (
        <Image src={photo} alt={`${vehicle.brand} ${vehicle.name}`} fill priority sizes="100vw" className="object-cover" />
      ) : <VehiclePhotoPlaceholder />}
    </div>
  );
}

// Pendant le téléchargement du module 3D, l'affiche reste en place (pas d'écran noir).
const VehicleCanvas = dynamic(() => import("./VehicleCanvas").then((m) => m.VehicleCanvas), {
  ssr: false,
  loading: () => null,
});

export function VehicleViewer({ vehicle }: { vehicle: Vehicle }) {
  const caps = useDeviceCapabilities();
  const poster = <Poster vehicle={vehicle} />;
  if (caps === null) return <div className="relative h-full w-full">{poster}</div>;
  if (vehicle.modelUrl && shouldUse3D(caps)) {
    return (
      <div className="relative h-full w-full">
        <div className="absolute inset-0">{poster}</div>
        <div className="absolute inset-0">
          <ViewerErrorBoundary fallback={<ImageFallback vehicle={vehicle} />}>
            <VehicleCanvas vehicle={vehicle} poster={poster} reducedMotion={caps.reducedMotion} />
          </ViewerErrorBoundary>
        </div>
      </div>
    );
  }
  return <ImageFallback vehicle={vehicle} />;
}
