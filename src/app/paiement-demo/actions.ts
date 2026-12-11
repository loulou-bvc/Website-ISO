"use server";

import { redirect } from "next/navigation";
import { getSql } from "@/lib/db/client";
import { payDemoDeposit } from "@/lib/payments/confirm";

export async function payDemoDepositAction(formData: FormData) {
  const reference = String(formData.get("reference") ?? "");
  const token = String(formData.get("token") ?? "");
  const sql = getSql();
  if (!sql) throw new Error("Base de données non configurée");
  const result = await payDemoDeposit(sql, reference, token);
  if (result === "jeton_invalide") redirect("/flotte");
  redirect(`/reservation/${reference}?t=${encodeURIComponent(token)}`);
}
