import postgres, { type Sql } from "postgres";

let client: Sql | null | undefined;

/** Connexion serveur à Postgres (local en développement, Supabase en production). null sans DATABASE_URL. */
export function getSql(): Sql | null {
  if (client !== undefined) return client;
  const url = process.env.DATABASE_URL;
  client = url ? postgres(url, { max: 5, prepare: false, idle_timeout: 20 }) : null;
  return client;
}
