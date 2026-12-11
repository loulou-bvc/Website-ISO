import postgres from "postgres";
import { migrate } from "../src/lib/db/migrate.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manquant");
  process.exit(1);
}
// prepare: false : requis derrière le pooler Supabase en mode transaction.
const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
const applied = await migrate(sql);
console.log(applied.length ? `Migrations appliquées : ${applied.join(", ")}` : "Base déjà à jour", "· seed appliqué");
await sql.end();
