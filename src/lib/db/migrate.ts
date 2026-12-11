import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Sql } from "postgres";

const ROOT = join(process.cwd(), "supabase");

/** Applique chaque migration une seule fois (table schema_migrations), puis le seed (idempotent). */
export async function migrate(sql: Sql, { seed = true }: { seed?: boolean } = {}): Promise<string[]> {
  // Une seule transaction avec un verrou de transaction : deux déploiements ne migrent jamais en même temps,
  // et le verrou est libéré au commit même derrière un pooler en mode transaction (Supabase).
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(726354)`;
    return run(tx as unknown as Sql, seed);
  });
}

async function run(sql: Sql, seed: boolean): Promise<string[]> {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  // Sur Supabase, toute table de public est exposée par l'API : RLS sans politique = aucun accès public.
  await sql`alter table schema_migrations enable row level security`;
  const done = new Set((await sql<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
  const files = readdirSync(join(ROOT, "migrations")).filter((f) => f.endsWith(".sql")).sort();
  const applied: string[] = [];
  for (const file of files) {
    if (done.has(file)) continue;
    await sql.unsafe(readFileSync(join(ROOT, "migrations", file), "utf8"));
    await sql`insert into schema_migrations (name) values (${file})`;
    applied.push(file);
  }
  if (seed) await sql.unsafe(readFileSync(join(ROOT, "seed.sql"), "utf8"));
  return applied;
}
