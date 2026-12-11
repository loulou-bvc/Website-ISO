import { Hero } from "@/components/home/Hero";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { FleetGrid } from "@/components/fleet/FleetGrid";
import { getFleet } from "@/lib/vehicles/queries";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { DEFAULT_WHATSAPP_TEXT, WHATSAPP_NUMBER } from "@/lib/brand";

export default async function Home() {
  const fleet = await getFleet();
  return (
    <>
      <Hero />
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
        <div className="mb-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">La flotte</p>
            <h2 className="mt-4 font-display text-4xl text-ivory md:text-6xl">Sept véhicules, aucun compromis.</h2>
          </div>
          <p className="max-w-sm text-sm font-light text-mist">Vans salon avec chauffeur pour vos soirées et tournages, voitures d&apos;exception à conduire vous-même.</p>
        </div>
        <FleetGrid vehicles={fleet} />
      </section>
      <section id="contact" className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 py-24 md:flex-row md:items-center md:justify-between md:px-10">
          <h2 className="font-display text-4xl text-ivory md:text-5xl">Une demande particulière ?</h2>
          <a href={buildWhatsAppUrl(WHATSAPP_NUMBER, DEFAULT_WHATSAPP_TEXT)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-champagne transition hover:bg-champagne hover:text-ink">
            Nous écrire
          </a>
        </div>
      </section>
      <WhatsAppButton />
    </>
  );
}
