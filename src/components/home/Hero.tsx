import Image from "next/image";
import Link from "next/link";
import { BRAND_TAGLINE } from "@/lib/brand";

// Mettre ici le chemin d'une vidéo (ex. "/hero/hero.mp4") quand le loueur fournit ses images.
const HERO_VIDEO: string | null = null;

export function Hero() {
  return (
    <section className="relative flex min-h-svh items-end overflow-hidden">
      {HERO_VIDEO ? (
        <video
          className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
          src={HERO_VIDEO}
          poster="/hero/poster.webp"
          autoPlay
          muted
          loop
          playsInline
        />
      ) : null}
      <Image src="/hero/poster.webp" alt="" fill priority sizes="100vw" className={`object-cover ${HERO_VIDEO ? "hidden motion-reduce:block" : ""}`} />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
      <div className="relative mx-auto w-full max-w-7xl px-5 pb-20 md:px-10 md:pb-28">
        <p className="mb-5 text-[11px] uppercase tracking-[0.4em] text-champagne">Paris · Vans VIP · Voitures d&apos;exception</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[1.05] text-ivory md:text-7xl lg:text-8xl">
          L&apos;arrivée qu&apos;on remarque.
        </h1>
        <p className="mt-6 max-w-xl text-base font-light text-mist md:text-lg">{BRAND_TAGLINE}.</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/flotte" className="rounded-full bg-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-ink transition hover:bg-champagne-soft">
            Découvrir la flotte
          </Link>
          <Link href="/flotte?mode=chauffeur" className="rounded-full border border-white/20 px-8 py-4 text-xs uppercase tracking-[0.25em] text-ivory transition hover:border-champagne">
            Avec chauffeur
          </Link>
        </div>
      </div>
    </section>
  );
}
