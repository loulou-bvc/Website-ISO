import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Sql } from "postgres";
import { getSql } from "@/lib/db/client";
import { FLEET } from "@/data/fleet";
import type { Vehicle, VehicleSource } from "./types";

export type VehicleRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: Vehicle["category"];
  modes: Vehicle["modes"];
  seats: number;
  price_from_eur: number;
  price_unit: Vehicle["priceUnit"];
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
    modes: r.modes,
    seats: r.seats,
    priceFromEur: r.price_from_eur,
    priceUnit: r.price_unit,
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
  "id, slug, name, brand, category, modes, seats, price_from_eur, price_unit, tagline, specs, photos, model_url, sequence_frames, hotspots";

export function createSupabaseSource(client: SupabaseClient): VehicleSource {
  return {
    async list() {
      const { data, error } = await client.from("vehicles").select(COLUMNS).eq("status", "active").order("sort_order");
      if (error) throw error;
      return (data as VehicleRow[]).map(mapVehicleRow);
    },
    async bySlug(slug) {
      const { data, error } = await client.from("vehicles").select(COLUMNS).eq("slug", slug).eq("status", "active").maybeSingle();
      if (error) throw error;
      return data ? mapVehicleRow(data as VehicleRow) : null;
    },
  };
}

export function createPostgresSource(sql: Sql): VehicleSource {
  const cols = sql.unsafe(COLUMNS);
  return {
    async list() {
      const rows = await sql<VehicleRow[]>`select ${cols} from vehicles where status = 'active' order by sort_order`;
      return rows.map(mapVehicleRow);
    },
    async bySlug(slug) {
      const [row] = await sql<VehicleRow[]>`select ${cols} from vehicles where slug = ${slug} and status = 'active'`;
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
