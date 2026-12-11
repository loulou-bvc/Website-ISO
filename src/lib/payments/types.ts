import type { BookingRecord } from "@/lib/booking/repository";

export type DepositContext = { accessToken: string; origin: string };

export type PaymentProvider = {
  name: "demo" | "stripe";
  startDeposit(booking: BookingRecord, ctx: DepositContext): Promise<{ redirectUrl: string }>;
};

export type ConfirmResult = "confirmee" | "deja_confirmee" | "introuvable" | "creneau_perdu";
