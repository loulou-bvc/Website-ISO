export type VehicleMode = "chauffeur" | "self";
export type VehicleCategory = "van" | "berline" | "suv" | "coupe";
export type PriceUnit = "heure" | "jour";

export type Hotspot = {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
};

export type Vehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  modes: VehicleMode[];
  seats: number;
  priceFromEur: number;
  priceUnit: PriceUnit;
  tagline: string;
  specs: { label: string; value: string }[];
  photos: string[];
  modelUrl: string | null;
  sequenceFrames: number | null;
  hotspots: Hotspot[];
};

export type VehicleSource = {
  list(): Promise<Vehicle[]>;
  bySlug(slug: string): Promise<Vehicle | null>;
};
