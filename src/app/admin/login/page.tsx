import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: `Espace loueur | ${BRAND_NAME}`, robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <section className="mx-auto flex min-h-svh max-w-sm flex-col justify-center px-6">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Espace loueur</p>
      <h1 className="mt-4 font-display text-5xl text-ivory">Connexion</h1>
      <LoginForm />
    </section>
  );
}
