"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, SESSION_HOURS, checkPassword, createSessionToken } from "@/lib/admin/session";

export async function loginAction(_prev: { error: string } | null, formData: FormData): Promise<{ error: string } | null> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { error: "Espace admin désactivé." };
  if (!checkPassword(String(formData.get("password") ?? ""), expected)) return { error: "Mot de passe incorrect." };
  (await cookies()).set(ADMIN_COOKIE, createSessionToken(expected, new Date()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
  redirect("/admin/planning");
}
