import { vi } from "vitest";
import { withTestDb } from "@/lib/db/test-db";
import { expireStaleBookings, findBookingByReference } from "@/lib/booking/repository";
import { markDepositPaid, payDemoDeposit } from "./confirm";
import { createVianoBooking, TEST_NOW } from "./test-helpers";

test("confirmer deux fois : confirmée puis déjà confirmée, un seul paiement enregistré", async () => {
  await withTestDb(async (sql) => {
    const { booking } = await createVianoBooking(sql);
    expect(await markDepositPaid(sql, booking.id, "demo", "demo-1")).toBe("confirmee");
    expect(await markDepositPaid(sql, booking.id, "demo", "demo-1")).toBe("deja_confirmee");
    const payments = await sql`select amount_eur from payments where booking_id = ${booking.id}`;
    expect(payments).toEqual([{ amount_eur: 144 }]);
    expect((await findBookingByReference(sql, booking.reference))?.status).toBe("confirmee");
  });
});

test("réservation inconnue", async () => {
  await withTestDb(async (sql) => {
    expect(await markDepositPaid(sql, "00000000-0000-4000-8000-000000000000", "demo", "x")).toBe("introuvable");
  });
});

test("paiement tardif d'une réservation expirée : confirmée si le créneau est libre, sinon créneau perdu", async () => {
  await withTestDb(async (sql) => {
    const first = await createVianoBooking(sql);
    const later = new Date(TEST_NOW.getTime() + 40 * 60_000);
    await expireStaleBookings(sql, later);
    expect(await markDepositPaid(sql, first.booking.id, "stripe", "cs_1")).toBe("confirmee");

    const second = await createVianoBooking(sql, "2027-03-20T21:00");
    await expireStaleBookings(sql, later);
    await createVianoBooking(sql, "2027-03-20T22:00", later);
    expect(await markDepositPaid(sql, second.booking.id, "stripe", "cs_2")).toBe("creneau_perdu");
  });
});

test("paiement de démo : jeton faux refusé, jeton juste confirme", async () => {
  await withTestDb(async (sql) => {
    const { booking, accessToken } = await createVianoBooking(sql);
    expect(await payDemoDeposit(sql, booking.reference, "faux-jeton")).toBe("jeton_invalide");
    expect(await payDemoDeposit(sql, "NX-INCONN", accessToken)).toBe("jeton_invalide");
    expect(await payDemoDeposit(sql, booking.reference, accessToken)).toBe("confirmee");
  });
});

test("Stripe configuré : le paiement de démo est refusé, même avec le bon jeton", async () => {
  await withTestDb(async (sql) => {
    const { booking, accessToken } = await createVianoBooking(sql);
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
    try {
      expect(await payDemoDeposit(sql, booking.reference, accessToken)).toBe("jeton_invalide");
      expect((await findBookingByReference(sql, booking.reference))?.status).toBe("attente_paiement");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
