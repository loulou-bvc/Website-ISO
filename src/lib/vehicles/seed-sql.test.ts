import { buildSeedSql } from "./seed-sql";
import type { Vehicle } from "./types";

const base: Vehicle = {
  id: "74f980ba-a01f-4f6e-afc0-ed7d2c7821f3", slug: "a", name: "A", brand: "B", category: "suv", seats: 5,
  rates: [{ mode: "self", unit: "jour", priceEur: 900, depositHoldEur: 4000 }], tagline: "L'intérieur parle", specs: [{ label: "Places", value: "5" }],
  photos: ["/p.webp"], modelUrl: null, sequenceFrames: null, hotspots: [],
};

test("une ligne insert par véhicule, avec ordre de tri", () => {
  const sql = buildSeedSql([base, { ...base, slug: "b" }]);
  expect(sql.match(/insert into vehicles /g)).toHaveLength(2);
  expect(sql).toMatch(/, 2\) on conflict/m);
});
test("upsert par slug, jamais de suppression (les réservations référencent les véhicules)", () => {
  const sql = buildSeedSql([base]);
  expect(sql).toContain("on conflict (slug) do update set");
  expect(sql).not.toMatch(/delete from vehicles/);
  expect(sql).toContain("'74f980ba-a01f-4f6e-afc0-ed7d2c7821f3'");
});
test("chaque véhicule de la flotte a un UUID fixe et unique", async () => {
  const { FLEET } = await import("@/data/fleet");
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  expect(FLEET.every((v) => uuid.test(v.id))).toBe(true);
  expect(new Set(FLEET.map((v) => v.id)).size).toBe(FLEET.length);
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

test("un tarif par mode, en upsert", () => {
  const sql = buildSeedSql([{ ...base, rates: [{ mode: "chauffeur", unit: "heure", priceEur: 90 }, { mode: "self", unit: "sur_demande" }] }]);
  expect(sql).toContain("'chauffeur', 'heure', 90, NULL) on conflict (vehicle_id, mode) do update");
  expect(sql).toContain("'self', 'sur_demande', NULL, NULL) on conflict (vehicle_id, mode) do update");
});
