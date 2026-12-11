import { createLocalSource, getVehicleSource, mapVehicleRow } from "./source";

test("renvoie les 7 véhicules dans l'ordre", async () => {
  const vs = await createLocalSource().list();
  expect(vs).toHaveLength(7);
  expect(vs[0].slug).toBe("viano-vip-lounge");
  expect(vs[1].rates.map((r) => r.mode)).toEqual(["chauffeur", "self"]);
});

test("slug inconnu renvoie null", async () => {
  expect(await createLocalSource().bySlug("xyz")).toBeNull();
});

test("lit le prix d'un véhicule par son slug", async () => {
  const v = await createLocalSource().bySlug("bentley-continental-gt");
  expect(v?.rates).toEqual([{ mode: "self", unit: "jour", priceEur: 1100, depositHoldEur: 5000 }]);
});

test("la G 63 n'a pas de modèle 3D (repli testé)", async () => {
  const v = await createLocalSource().bySlug("amg-g63");
  expect(v?.modelUrl).toBeNull();
});

test("convertit une ligne Supabase snake_case en camelCase", () => {
  const v = mapVehicleRow({
    id: "u1", slug: "s", name: "N", brand: "B", category: "suv", seats: 5,
    rates: [{ mode: "self", unit: "sur_demande", price_eur: null, deposit_hold_eur: null }], tagline: "t", specs: [], photos: [],
    model_url: null, sequence_frames: null, hotspots: [],
  });
  expect(v).toMatchObject({ rates: [{ mode: "self", unit: "sur_demande" }], modelUrl: null, sequenceFrames: null });
});

test("sans variables Supabase, la source locale est utilisée", async () => {
  const vs = await getVehicleSource({}).list();
  expect(vs).toHaveLength(7);
});

test("Maybach : un tarif par mode", async () => {
  const v = await createLocalSource().bySlug("maybach-classe-s");
  expect(v?.rates).toEqual([
    { mode: "chauffeur", unit: "heure", priceEur: 110 },
    { mode: "self", unit: "jour", priceEur: 1400, depositHoldEur: 5000 },
  ]);
});

test("Cullinan : sans chauffeur sur demande", async () => {
  const v = await createLocalSource().bySlug("rolls-royce-cullinan");
  expect(v?.rates.find((r) => r.mode === "self")).toEqual({ mode: "self", unit: "sur_demande" });
});
