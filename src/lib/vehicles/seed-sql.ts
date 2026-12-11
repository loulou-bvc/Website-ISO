import type { Vehicle } from "./types";

const str = (s: string) => `'${s.replace(/'/g, "''")}'`;
const nullable = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" ? String(v) : str(v));
const arr = (xs: string[]) => (xs.length ? `ARRAY[${xs.map(str).join(", ")}]` : "'{}'::text[]");
const json = (v: unknown) => `${str(JSON.stringify(v))}::jsonb`;

const UPDATE_COLUMNS = ["name", "brand", "category", "modes", "seats", "price_from_eur", "price_unit", "tagline", "specs", "photos", "model_url", "sequence_frames", "hotspots", "sort_order"];

// Upsert par slug : les réservations référencent les véhicules, on ne supprime jamais.
export function buildSeedSql(fleet: Vehicle[]): string {
  const rows = fleet.map(
    (v, i) =>
      `insert into vehicles (id, slug, name, brand, category, modes, seats, price_from_eur, price_unit, tagline, specs, photos, model_url, sequence_frames, hotspots, sort_order) values (${[
        str(v.id), str(v.slug), str(v.name), str(v.brand), str(v.category), arr(v.modes), v.seats, v.priceFromEur, str(v.priceUnit),
        str(v.tagline), json(v.specs), arr(v.photos), nullable(v.modelUrl), nullable(v.sequenceFrames), json(v.hotspots), i + 1,
      ].join(", ")}) on conflict (slug) do update set ${UPDATE_COLUMNS.map((c) => `${c} = excluded.${c}`).join(", ")};`,
  );
  return ["-- Généré par scripts/gen-seed.ts depuis src/data/fleet.ts. Ne pas modifier à la main.", ...rows, ""].join("\n");
}
