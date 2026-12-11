import Link from "next/link";

export default function NotFound() {
  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">404</p>
      <h1 className="mt-4 font-display text-5xl text-ivory md:text-7xl">Page introuvable</h1>
      <p className="mt-6 max-w-md text-sm font-light text-mist">Cette adresse ne mène nulle part. La flotte, elle, vous attend.</p>
      <Link href="/flotte" className="mt-10 rounded-full border border-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-champagne transition hover:bg-champagne hover:text-ink">
        Voir la flotte
      </Link>
    </section>
  );
}
