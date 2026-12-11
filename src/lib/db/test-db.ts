import { randomBytes } from "node:crypto";
import postgres, { type Sql } from "postgres";
import { migrate } from "./migrate";

const ADMIN_URL = process.env.TEST_DATABASE_ADMIN_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";

/** Crée une base jetable, la migre et la remplit, exécute fn, puis la supprime. */
export async function withTestDb(fn: (sql: Sql) => Promise<void>): Promise<void> {
  const name = `noctis_test_${randomBytes(6).toString("hex")}`;
  const admin = postgres(ADMIN_URL, { max: 1, onnotice: () => {} });
  await admin.unsafe(`create database ${name}`);
  const url = new URL(ADMIN_URL);
  url.pathname = `/${name}`;
  const sql = postgres(url.toString(), { max: 4, onnotice: () => {} });
  try {
    await migrate(sql);
    await fn(sql);
  } finally {
    await sql.end();
    await admin.unsafe(`drop database if exists ${name} with (force)`);
    await admin.end();
  }
}
