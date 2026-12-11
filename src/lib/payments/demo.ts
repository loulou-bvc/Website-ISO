import type { PaymentProvider } from "./types";

export const demoProvider: PaymentProvider = {
  name: "demo",
  async startDeposit(booking, { accessToken }) {
    return { redirectUrl: `/paiement-demo/${booking.reference}?t=${encodeURIComponent(accessToken)}` };
  },
};
