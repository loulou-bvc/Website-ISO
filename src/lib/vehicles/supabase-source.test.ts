import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseSource, type VehicleRow } from "./source";

const row: VehicleRow = {
  id: "u1", slug: "amg-g63", name: "G 63", brand: "Mercedes-AMG", category: "suv", seats: 5,
  rates: [{ mode: "self", unit: "jour", price_eur: 900, deposit_hold_eur: 4000 }], tagline: "t", specs: [], photos: [], model_url: null, sequence_frames: null, hotspots: [],
};

function stubClient(result: { data: unknown; error: unknown }) {
  const calls: unknown[][] = [];
  const builder: Record<string, unknown> = {};
  for (const m of ["select", "eq", "order", "maybeSingle"]) {
    builder[m] = (...args: unknown[]) => {
      calls.push([m, ...args]);
      return builder;
    };
  }
  builder.then = (resolve: (r: unknown) => unknown) => resolve(result);
  const client = { from: (t: string) => { calls.push(["from", t]); return builder; } } as unknown as SupabaseClient;
  return { client, calls };
}

test("list lit les véhicules actifs triés et les convertit", async () => {
  const { client, calls } = stubClient({ data: [row], error: null });
  const vs = await createSupabaseSource(client).list();
  expect(calls).toContainEqual(["from", "vehicles"]);
  expect(calls).toContainEqual(["eq", "status", "active"]);
  expect(calls).toContainEqual(["order", "sort_order"]);
  expect(vs[0].rates).toEqual([{ mode: "self", unit: "jour", priceEur: 900, depositHoldEur: 4000 }]);
});

test("bySlug filtre par slug et renvoie null si absent", async () => {
  const { client, calls } = stubClient({ data: null, error: null });
  expect(await createSupabaseSource(client).bySlug("xyz")).toBeNull();
  expect(calls).toContainEqual(["eq", "slug", "xyz"]);
  expect(calls).toContainEqual(["maybeSingle"]);
});

test("une erreur Supabase est relancée", async () => {
  const { client } = stubClient({ data: null, error: new Error("boom") });
  await expect(createSupabaseSource(client).list()).rejects.toThrow("boom");
});
