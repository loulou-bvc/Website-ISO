export type VehicleMode = "chauffeur" | "self";
export type VehicleCategory = "van" | "berline" | "suv" | "coupe";

export type Hotspot = {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
};

export type Rate =
  | { mode: "chauffeur"; unit: "heure"; priceEur: number }
  | { mode: "self"; unit: "jour"; priceEur: number; depositHoldEur: number }
  | { mode: "self"; unit: "sur_demande" };

export type Vehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  seats: number;
  /** Un tarif par mode proposé, avec chauffeur en premier. */
  rates: Rate[];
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
