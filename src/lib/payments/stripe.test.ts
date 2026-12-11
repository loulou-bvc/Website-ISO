import type Stripe from "stripe";
import { withTestDb } from "@/lib/db/test-db";
import { findBookingByReference } from "@/lib/booking/repository";
import { createStripeProvider, handleStripeWebhook } from "./stripe";
import { createVianoBooking } from "./test-helpers";

test("la session Stripe porte l'acompte en centimes, la réservation et les URL de retour", async () => {
  await withTestDb(async (sql) => {
    const { booking, accessToken } = await createVianoBooking(sql);
    let params: Stripe.Checkout.SessionCreateParams | undefined;
    const client = { checkout: { sessions: { create: async (p: Stripe.Checkout.SessionCreateParams) => { params = p; return { url: "https://checkout.stripe.test/s/1" }; } } } };
    const provider = createStripeProvider(client as unknown as Stripe);
    const { redirectUrl } = await provider.startDeposit(booking, { accessToken, origin: "https://noctis.test" });
    expect(redirectUrl).toBe("https://checkout.stripe.test/s/1");
    expect(params?.line_items?.[0].price_data?.unit_amount).toBe(14400);
    expect(params?.line_items?.[0].price_data?.currency).toBe("eur");
    expect(params?.metadata).toEqual({ booking_id: booking.id, reference: booking.reference });
    expect(params?.success_url).toBe(`https://noctis.test/reservation/${booking.reference}?t=${accessToken}`);
  });
});

test("webhook : signature invalide refusée sans rien changer, événement valide confirme", async () => {
  await withTestDb(async (sql) => {
    const { booking } = await createVianoBooking(sql);
    const event = { type: "checkout.session.completed", data: { object: { id: "cs_test", payment_status: "paid", metadata: { booking_id: booking.id } } } };
    const stripe = {
      webhooks: {
        constructEvent: (body: string, signature: string) => {
          if (signature !== "valide") throw new Error("No signatures found matching the expected signature");
          return JSON.parse(body);
        },
      },
    } as unknown as Stripe;
    const bad = await handleStripeWebhook(JSON.stringify(event), "falsifiee", { stripe, secret: "whsec", sql });
    expect(bad.status).toBe(400);
    expect((await findBookingByReference(sql, booking.reference))?.status).toBe("attente_paiement");
    const good = await handleStripeWebhook(JSON.stringify(event), "valide", { stripe, secret: "whsec", sql });
    expect(good.status).toBe(200);
    expect((await findBookingByReference(sql, booking.reference))?.status).toBe("confirmee");
    const replay = await handleStripeWebhook(JSON.stringify(event), "valide", { stripe, secret: "whsec", sql });
    expect(replay.status).toBe(200);
    expect((await sql`select count(*)::int as n from payments`)[0].n).toBe(1);
  });
});
