import { createLocalSource, getVehicleSource, mapVehicleRow } from "./source";

test("renvoie les 7 véhicules dans l'ordre", async () => {
  const vs = await createLocalSource().list();
  expect(vs).toHaveLength(7);
  expect(vs[0].slug).toBe("viano-vip-lounge");
  expect(vs[1].modes).toEqual(["chauffeur", "self"]);
});

test("slug inconnu renvoie null", async () => {
  expect(await createLocalSource().bySlug("xyz")).toBeNull();
});

test("lit le prix d'un véhicule par son slug", async () => {
  const v = await createLocalSource().bySlug("bentley-continental-gt");
  expect(v?.priceFromEur).toBe(1100);
  expect(v?.priceUnit).toBe("jour");
});

test("la G 63 n'a pas de modèle 3D (repli testé)", async () => {
  const v = await createLocalSource().bySlug("amg-g63");
  expect(v?.modelUrl).toBeNull();
});

test("convertit une ligne Supabase snake_case en camelCase", () => {
  const v = mapVehicleRow({
    id: "u1", slug: "s", name: "N", brand: "B", category: "suv", modes: ["self"], seats: 5,
    price_from_eur: 900, price_unit: "jour", tagline: "t", specs: [], photos: [],
    model_url: null, sequence_frames: null, hotspots: [],
  });
  expect(v).toMatchObject({ priceFromEur: 900, priceUnit: "jour", modelUrl: null, sequenceFrames: null });
});

test("sans variables Supabase, la source locale est utilisée", async () => {
  const vs = await getVehicleSource({}).list();
  expect(vs).toHaveLength(7);
});
