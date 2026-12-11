import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";

export function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-ink/85 to-ink/40 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-10">
        <Link href="/" className="font-display text-2xl tracking-[0.35em] text-ivory">
          {BRAND_NAME}
        </Link>
        <nav className="flex items-center gap-6 text-xs uppercase tracking-[0.25em] text-mist">
          <Link href="/flotte" className="transition-colors hover:text-champagne">Flotte</Link>
          <Link href="/#contact" className="transition-colors hover:text-champagne">Contact</Link>
        </nav>
      </div>
    </header>
  );
}
