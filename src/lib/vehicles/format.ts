import type { PriceUnit, Vehicle, VehicleMode } from "./types";

export function formatPriceFrom(v: { priceFromEur: number; priceUnit: PriceUnit }): string {
  return `À partir de ${v.priceFromEur.toLocaleString("fr-FR")} € / ${v.priceUnit}`;
}

const MODE_LABELS: Record<VehicleMode, string> = { chauffeur: "Avec chauffeur", self: "Sans chauffeur" };

export function modeLabels(modes: VehicleMode[]): string[] {
  return modes.map((m) => MODE_LABELS[m]);
}

export function filterVehiclesByMode(vehicles: Vehicle[], mode: VehicleMode | "all"): Vehicle[] {
  return mode === "all" ? vehicles : vehicles.filter((v) => v.modes.includes(mode));
}
