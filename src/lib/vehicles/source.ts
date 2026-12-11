import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Sql } from "postgres";
import { getSql } from "@/lib/db/client";
import { FLEET } from "@/data/fleet";
import type { Rate, Vehicle, VehicleSource } from "./types";

export type RateRow = {
  mode: Rate["mode"];
  unit: Rate["unit"];
  price_eur: number | null;
  deposit_hold_eur: number | null;
};

const MODE_ORDER: Record<Rate["mode"], number> = { chauffeur: 0, self: 1 };

export function mapRateRow(r: RateRow): Rate {
  if (r.unit === "sur_demande") return { mode: "self", unit: "sur_demande" };
  if (r.mode === "chauffeur") return { mode: "chauffeur", unit: "heure", priceEur: Number(r.price_eur) };
  return { mode: "self", unit: "jour", priceEur: Number(r.price_eur), depositHoldEur: Number(r.deposit_hold_eur) };
}

export type VehicleRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: Vehicle["category"];
  seats: number;
  rates: RateRow[];
  tagline: string;
  specs: Vehicle["specs"];
  photos: string[];
  model_url: string | null;
  sequence_frames: number | null;
  hotspots: Vehicle["hotspots"];
};

export function mapVehicleRow(r: VehicleRow): Vehicle {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    brand: r.brand,
    category: r.category,
    seats: r.seats,
    rates: [...r.rates].sort((a, b) => MODE_ORDER[a.mode] - MODE_ORDER[b.mode]).map(mapRateRow),
    tagline: r.tagline,
    specs: r.specs,
    photos: r.photos,
    modelUrl: r.model_url,
    sequenceFrames: r.sequence_frames,
    hotspots: r.hotspots,
  };
}

export function createLocalSource(fleet: Vehicle[] = FLEET): VehicleSource {
  return {
    list: async () => fleet,
    bySlug: async (slug) => fleet.find((v) => v.slug === slug) ?? null,
  };
}

const COLUMNS =
  "id, slug, name, brand, category, seats, tagline, specs, photos, model_url, sequence_frames, hotspots";
const SUPABASE_COLUMNS = `${COLUMNS}, rates:vehicle_rates(mode, unit, price_eur, deposit_hold_eur)`;

export function createSupabaseSource(client: SupabaseClient): VehicleSource {
  return {
    async list() {
      const { data, error } = await client.from("vehicles").select(SUPABASE_COLUMNS).eq("status", "active").order("sort_order");
      if (error) throw error;
      return (data as VehicleRow[]).map(mapVehicleRow);
    },
    async bySlug(slug) {
      const { data, error } = await client.from("vehicles").select(SUPABASE_COLUMNS).eq("slug", slug).eq("status", "active").maybeSingle();
      if (error) throw error;
      return data ? mapVehicleRow(data as VehicleRow) : null;
    },
  };
}

export function createPostgresSource(sql: Sql): VehicleSource {
  const cols = sql.unsafe(COLUMNS.split(", ").map((c) => `v.${c}`).join(", "));
  const rates = sql.unsafe(
    "coalesce((select json_agg(json_build_object('mode', r.mode, 'unit', r.unit, 'price_eur', r.price_eur, 'deposit_hold_eur', r.deposit_hold_eur)) from vehicle_rates r where r.vehicle_id = v.id), '[]') as rates",
  );
  return {
    async list() {
      const rows = await sql<VehicleRow[]>`select ${cols}, ${rates} from vehicles v where v.status = 'active' order by v.sort_order`;
      return rows.map(mapVehicleRow);
    },
    async bySlug(slug) {
      const [row] = await sql<VehicleRow[]>`select ${cols}, ${rates} from vehicles v where v.slug = ${slug} and v.status = 'active'`;
      return row ? mapVehicleRow(row) : null;
    },
  };
}

type SupabaseEnv = { url?: string; anonKey?: string; sql?: Sql | null };

/** Priorité : Postgres (DATABASE_URL), puis Supabase (clés publiques), puis la flotte locale. */
export function getVehicleSource(
  env: SupabaseEnv = { url: process.env.NEXT_PUBLIC_SUPABASE_URL, anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, sql: getSql() },
): VehicleSource {
  if (env.sql) return createPostgresSource(env.sql);
  if (env.url && env.anonKey) {
    return createSupabaseSource(createClient(env.url, env.anonKey, { auth: { persistSession: false } }));
  }
  return createLocalSource();
}
