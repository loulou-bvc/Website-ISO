import Link from "next/link";

const OPTIONS = [
  { value: "all", label: "Tous", href: "/flotte" },
  { value: "chauffeur", label: "Avec chauffeur", href: "/flotte?mode=chauffeur" },
  { value: "self", label: "Sans chauffeur", href: "/flotte?mode=self" },
] as const;

export function FleetFilter({ active }: { active: "all" | "chauffeur" | "self" }) {
  return (
    <nav aria-label="Filtrer la flotte" className="flex flex-wrap gap-3">
      {OPTIONS.map((o) => (
        <Link
          key={o.value}
          href={o.href}
          aria-current={active === o.value ? "page" : undefined}
          className={`rounded-full border px-5 py-2 text-xs uppercase tracking-[0.2em] transition-colors ${
            active === o.value ? "border-champagne bg-champagne text-ink" : "border-white/15 text-mist hover:border-champagne/60 hover:text-ivory"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
