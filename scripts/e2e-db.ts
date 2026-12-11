// Base dédiée aux tests de bout en bout : recréée vide puis migrée à chaque démarrage du serveur de test.
import postgres from "postgres";
import { migrate } from "../src/lib/db/migrate.ts";

const admin = process.env.TEST_DATABASE_ADMIN_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";
const target = new URL(process.env.DATABASE_URL ?? "");
const name = target.pathname.slice(1);
if (!/^noctis_e2e\w*$/.test(name)) throw new Error(`Refus de réinitialiser la base « ${name} » (attendu : noctis_e2e…)`);
const root = postgres(admin, { max: 1, onnotice: () => {} });
await root.unsafe(`drop database if exists ${name} with (force)`);
await root.unsafe(`create database ${name}`);
await root.end();
const sql = postgres(target.toString(), { max: 1, onnotice: () => {} });
await migrate(sql);
await sql.end();
console.log(`Base ${name} prête`);
