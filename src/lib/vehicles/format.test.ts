import { filterVehiclesByMode, formatPriceFrom, modeLabels } from "./format";
import type { Vehicle } from "./types";

test("prix à l'heure", () => {
  expect(formatPriceFrom({ priceFromEur: 90, priceUnit: "heure" })).toBe("À partir de 90 € / heure");
});
test("séparateur de milliers français", () => {
  expect(formatPriceFrom({ priceFromEur: 1100, priceUnit: "jour" })).toBe("À partir de 1 100 € / jour");
});
test("libellés de modes", () => {
  expect(modeLabels(["chauffeur", "self"])).toEqual(["Avec chauffeur", "Sans chauffeur"]);
});
test("un véhicule aux deux modes apparaît dans les deux filtres", () => {
  const both = { modes: ["chauffeur", "self"] } as Vehicle;
  const self = { modes: ["self"] } as Vehicle;
  expect(filterVehiclesByMode([both, self], "chauffeur")).toEqual([both]);
  expect(filterVehiclesByMode([both, self], "self")).toEqual([both, self]);
  expect(filterVehiclesByMode([both, self], "all")).toEqual([both, self]);
});
