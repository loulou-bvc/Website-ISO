"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Un instant</p>
      <h1 className="mt-4 font-display text-5xl text-ivory md:text-6xl">Une erreur est survenue</h1>
      <p className="mt-6 max-w-md text-sm font-light text-mist">Nous n&apos;avons pas pu afficher cette page. Réessayez, ou écrivez-nous sur WhatsApp.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={reset} className="rounded-full bg-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-ink">Réessayer</button>
        <Link href="/flotte" className="rounded-full border border-white/20 px-8 py-4 text-xs uppercase tracking-[0.25em] text-ivory">Voir la flotte</Link>
      </div>
    </section>
  );
}
