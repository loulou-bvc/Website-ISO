import { buildSeedSql } from "./seed-sql";
import type { Vehicle } from "./types";

const base: Vehicle = {
  id: "x", slug: "a", name: "A", brand: "B", category: "suv", modes: ["self"], seats: 5,
  priceFromEur: 900, priceUnit: "jour", tagline: "L'intérieur parle", specs: [{ label: "Places", value: "5" }],
  photos: ["/p.webp"], modelUrl: null, sequenceFrames: null, hotspots: [],
};

test("une ligne insert par véhicule, avec ordre de tri", () => {
  const sql = buildSeedSql([base, { ...base, slug: "b" }]);
  expect(sql.match(/insert into vehicles/g)).toHaveLength(2);
  expect(sql).toMatch(/, 2\);$/m);
});
test("échappe les apostrophes", () => {
  expect(buildSeedSql([base])).toContain("'L''intérieur parle'");
});
test("model_url nul écrit NULL", () => {
  expect(buildSeedSql([base])).toMatch(/NULL, NULL, '\[\]'/);
});

test("supabase/seed.sql est à jour avec src/data/fleet.ts", async () => {
  const { readFileSync } = await import("node:fs");
  const { FLEET } = await import("@/data/fleet");
  expect(readFileSync("supabase/seed.sql", "utf8")).toBe(buildSeedSql(FLEET));
});
