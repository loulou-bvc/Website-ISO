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
  expect(sql).toContain("2);");
});
test("échappe les apostrophes", () => {
  expect(buildSeedSql([base])).toContain("'L''intérieur parle'");
});
test("model_url nul écrit NULL", () => {
  expect(buildSeedSql([base])).toMatch(/NULL, NULL, '\[\]'/);
});
