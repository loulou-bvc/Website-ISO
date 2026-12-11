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

test("la table des migrations est protégée par RLS (exposée sinon par l'API Supabase)", async () => {
  await withTestDb(async (sql) => {
    const [{ relrowsecurity }] = await sql`select relrowsecurity from pg_class where relname = 'schema_migrations'`;
    expect(relrowsecurity).toBe(true);
  });
});

test("supprimer une réservation payée est interdit (traçabilité des paiements)", async () => {
  await withTestDb(async (sql) => {
    const [{ confdeltype }] = await sql`select confdeltype from pg_constraint where conrelid = 'payments'::regclass and contype = 'f'`;
    expect(confdeltype).toBe("r");
  });
});

test("après migration, aucun verrou consultatif ne reste posé (compatible pooler en mode transaction)", async () => {
  await withTestDb(async (sql) => {
    const { migrate } = await import("@/lib/db/migrate");
    await migrate(sql);
    const [{ n }] = await sql`select count(*)::int as n from pg_locks where locktype = 'advisory'`;
    expect(n).toBe(0);
  });
});
