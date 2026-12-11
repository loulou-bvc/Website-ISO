import type { Rate, Vehicle, VehicleMode } from "./types";

const eur = (n: number) => `${n.toLocaleString("fr-FR")} €`;

export function formatRate(r: Rate): string {
  if (r.unit === "sur_demande") return "Sur demande";
  return `${eur(r.priceEur)} / ${r.unit}`;
}

export const isPayableOnline = (r: Rate): r is Exclude<Rate, { unit: "sur_demande" }> => r.unit !== "sur_demande";

export function formatPriceFrom(v: Pick<Vehicle, "rates">): string {
  const payable = v.rates.find(isPayableOnline);
  return payable ? `À partir de ${formatRate(payable)}` : "Sur demande";
}

export function vehicleModes(v: Pick<Vehicle, "rates">): VehicleMode[] {
  const modes = new Set(v.rates.map((r) => r.mode));
  return (["chauffeur", "self"] as const).filter((m) => modes.has(m));
}

export function rateFor(v: Pick<Vehicle, "rates">, mode: VehicleMode): Rate | undefined {
  return v.rates.find((r) => r.mode === mode);
}

const MODE_LABELS: Record<VehicleMode, string> = { chauffeur: "Avec chauffeur", self: "Sans chauffeur" };

export function modeLabels(modes: VehicleMode[]): string[] {
  return modes.map((m) => MODE_LABELS[m]);
}

export function filterVehiclesByMode(vehicles: Vehicle[], mode: VehicleMode | "all"): Vehicle[] {
  return mode === "all" ? vehicles : vehicles.filter((v) => v.rates.some((r) => r.mode === mode));
}
