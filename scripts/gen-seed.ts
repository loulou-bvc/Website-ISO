import { writeFileSync } from "node:fs";
import { FLEET } from "../src/data/fleet.ts";
import { buildSeedSql } from "../src/lib/vehicles/seed-sql.ts";

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), buildSeedSql(FLEET));
console.log(`supabase/seed.sql : ${FLEET.length} véhicules`);
