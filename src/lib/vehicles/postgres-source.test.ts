import { withTestDb } from "@/lib/db/test-db";
import { createPostgresSource } from "./source";

test("la source Postgres lit les 7 véhicules dans l'ordre et ignore un slug inconnu", async () => {
  await withTestDb(async (sql) => {
    const source = createPostgresSource(sql);
    const vs = await source.list();
    expect(vs.map((v) => v.slug)).toHaveLength(7);
    expect(vs[0].slug).toBe("viano-vip-lounge");
    expect(vs[1].rates).toEqual([
      { mode: "chauffeur", unit: "heure", priceEur: 110 },
      { mode: "self", unit: "jour", priceEur: 1400, depositHoldEur: 5000 },
    ]);
    expect((await source.bySlug("rolls-royce-cullinan"))?.rates[1]).toEqual({ mode: "self", unit: "sur_demande" });
    expect(await source.bySlug("xyz")).toBeNull();
    expect((await source.bySlug("amg-g63"))?.modelUrl).toBeNull();
  });
});

test("les migrations sont rejouables sans erreur", async () => {
  await withTestDb(async (sql) => {
    const { migrate } = await import("@/lib/db/migrate");
    await migrate(sql);
    const [{ n }] = await sql`select count(*)::int as n from vehicles`;
    expect(n).toBe(7);
  });
});
