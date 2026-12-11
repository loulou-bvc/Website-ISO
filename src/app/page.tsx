import { BRAND_TAGLINE } from "@/lib/brand";

export default function Home() {
  return (
    <section className="flex min-h-svh items-center justify-center px-6">
      <h1 className="font-display text-5xl text-ivory">{BRAND_TAGLINE}</h1>
    </section>
  );
}
