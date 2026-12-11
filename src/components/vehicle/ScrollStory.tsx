"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Vehicle } from "@/lib/vehicles/types";

export function ScrollStory({ vehicle }: { vehicle: Vehicle }) {
  const root = useRef<HTMLElement>(null);
  const points = vehicle.specs.slice(0, 3);

  useEffect(() => {
    if (!root.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=180%", scrub: 0.8, pin: true },
      });
      tl.fromTo("[data-story-image]", { scale: 1.15 }, { scale: 1, ease: "none", duration: 3 }, 0);
      gsap.utils.toArray<HTMLElement>("[data-story-point]").forEach((el, i) => {
        tl.fromTo(el, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.6 }, i);
        if (i < points.length - 1) tl.to(el, { autoAlpha: 0, y: -60, duration: 0.5 }, i + 0.75);
      });
    }, root);
    return () => ctx.revert();
  }, [points.length]);

  return (
    <section ref={root} className="relative h-svh overflow-hidden">
      <div data-story-image className="absolute inset-0">
        <Image src={vehicle.photos[1]} alt="" fill sizes="100vw" className="object-cover opacity-60" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className="relative mx-auto grid h-full max-w-7xl items-center px-5 md:px-10">
        {points.map((p) => (
          <div key={p.label} data-story-point className="col-start-1 row-start-1 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">{p.label}</p>
            <p className="mt-4 font-display text-6xl leading-none text-ivory md:text-8xl">{p.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
