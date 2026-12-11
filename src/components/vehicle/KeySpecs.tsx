import type { Vehicle } from "@/lib/vehicles/types";

export function KeySpecs({ vehicle }: { vehicle: Vehicle }) {
  return (
    <section data-testid="key-specs" className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-32">
      <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">Fiche technique</p>
      <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 md:grid-cols-4">
        {vehicle.specs.map((s) => (
          <div key={s.label} className="border-t border-white/10 pt-6">
            <dt className="text-[11px] uppercase tracking-[0.25em] text-mist">{s.label}</dt>
            <dd className="mt-3 font-display text-3xl leading-tight text-ivory md:text-4xl">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
