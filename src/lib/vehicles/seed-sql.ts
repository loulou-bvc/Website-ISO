import type { Vehicle } from "./types";

const str = (s: string) => `'${s.replace(/'/g, "''")}'`;
const nullable = (v: string | number | null) => (v === null ? "NULL" : typeof v === "number" ? String(v) : str(v));
const arr = (xs: string[]) => (xs.length ? `ARRAY[${xs.map(str).join(", ")}]` : "'{}'::text[]");
const json = (v: unknown) => `${str(JSON.stringify(v))}::jsonb`;

const UPDATE_COLUMNS = ["name", "brand", "category", "seats", "tagline", "specs", "photos", "model_url", "sequence_frames", "hotspots", "sort_order"];

// Upsert par slug : les réservations référencent les véhicules, on ne supprime jamais.
export function buildSeedSql(fleet: Vehicle[]): string {
  const rows = fleet.map(
    (v, i) =>
      `insert into vehicles (id, slug, name, brand, category, seats, tagline, specs, photos, model_url, sequence_frames, hotspots, sort_order) values (${[
        str(v.id), str(v.slug), str(v.name), str(v.brand), str(v.category), v.seats,
        str(v.tagline), json(v.specs), arr(v.photos), nullable(v.modelUrl), nullable(v.sequenceFrames), json(v.hotspots), i + 1,
      ].join(", ")}) on conflict (slug) do update set ${UPDATE_COLUMNS.map((c) => `${c} = excluded.${c}`).join(", ")};`,
  );
  const rates = fleet.flatMap((v) =>
    v.rates.map((r) => {
      const price = r.unit === "sur_demande" ? null : r.priceEur;
      const hold = r.unit === "jour" ? r.depositHoldEur : null;
      return `insert into vehicle_rates (vehicle_id, mode, unit, price_eur, deposit_hold_eur) values (${[str(v.id), str(r.mode), str(r.unit), nullable(price), nullable(hold)].join(", ")}) on conflict (vehicle_id, mode) do update set unit = excluded.unit, price_eur = excluded.price_eur, deposit_hold_eur = excluded.deposit_hold_eur;`;
    }),
  );
  return ["-- Généré par scripts/gen-seed.ts depuis src/data/fleet.ts. Ne pas modifier à la main.", ...rows, ...rates, ""].join("\n");
}
