import { filterVehiclesByMode, formatPriceFrom, formatRate, modeLabels, vehicleModes } from "./format";
import type { Rate, Vehicle } from "./types";

const chauffeur: Rate = { mode: "chauffeur", unit: "heure", priceEur: 110 };
const selfDay: Rate = { mode: "self", unit: "jour", priceEur: 1400, depositHoldEur: 5000 };
const selfQuote: Rate = { mode: "self", unit: "sur_demande" };

test("tarif à l'heure", () => expect(formatRate(chauffeur)).toBe("110 € / heure"));
test("tarif à la journée avec séparateur de milliers français", () => expect(formatRate(selfDay)).toBe("1 400 € / jour"));
test("tarif sur demande", () => expect(formatRate(selfQuote)).toBe("Sur demande"));

test("à partir de : premier tarif payable en ligne", () => {
  expect(formatPriceFrom({ rates: [chauffeur, selfDay] })).toBe("À partir de 110 € / heure");
  expect(formatPriceFrom({ rates: [selfQuote, chauffeur] })).toBe("À partir de 110 € / heure");
});
test("à partir de : uniquement sur demande", () => expect(formatPriceFrom({ rates: [selfQuote] })).toBe("Sur demande"));

test("modes déduits des tarifs, chauffeur d'abord", () => {
  expect(vehicleModes({ rates: [selfDay, chauffeur] })).toEqual(["chauffeur", "self"]);
});
test("libellés de modes", () => expect(modeLabels(["chauffeur", "self"])).toEqual(["Avec chauffeur", "Sans chauffeur"]));

test("un véhicule aux deux modes apparaît dans les deux filtres", () => {
  const both = { rates: [chauffeur, selfQuote] } as Vehicle;
  const self = { rates: [selfDay] } as Vehicle;
  expect(filterVehiclesByMode([both, self], "chauffeur")).toEqual([both]);
  expect(filterVehiclesByMode([both, self], "self")).toEqual([both, self]);
  expect(filterVehiclesByMode([both, self], "all")).toEqual([both, self]);
});
