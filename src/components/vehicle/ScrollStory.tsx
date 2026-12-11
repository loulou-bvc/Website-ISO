"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Vehicle } from "@/lib/vehicles/types";
import { usePrefersReducedMotion } from "@/lib/device/use-reduced-motion";

// Par défaut (et avec la réduction des animations), les arguments sont simplement empilés.
// Quand l'animation tourne, ils se superposent et défilent un par un, section épinglée.
export function ScrollStory({ vehicle }: { vehicle: Vehicle }) {
  const root = useRef<HTMLElement>(null);
  const animated = !usePrefersReducedMotion();
  const points = vehicle.specs.slice(0, 3);
  const image = vehicle.photos[1] ?? vehicle.photos[0];

  useEffect(() => {
    if (!animated || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=180%", scrub: true, pin: true },
      });
      tl.fromTo("[data-story-image]", { scale: 1.15 }, { scale: 1, ease: "none", duration: 3 }, 0);
      gsap.utils.toArray<HTMLElement>("[data-story-point]").forEach((el, i, all) => {
        tl.fromTo(el, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.6 }, i);
        if (i < all.length - 1) tl.to(el, { autoAlpha: 0, y: -60, duration: 0.5 }, i + 0.75);
      });
    }, root);
    return () => ctx.revert();
  }, [animated]);

  if (!image || points.length === 0) return null;

  return (
    <section ref={root} className={`relative overflow-hidden ${animated ? "h-svh" : "py-24"}`}>
      <div data-story-image className="absolute inset-0">
        <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-60" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className={`relative mx-auto h-full max-w-7xl px-5 md:px-10 ${animated ? "grid items-center" : "flex flex-col gap-16"}`}>
        {points.map((p) => (
          <div key={p.label} data-story-point className={`max-w-xl ${animated ? "col-start-1 row-start-1" : ""}`}>
            <p className="text-[11px] uppercase tracking-[0.4em] text-champagne">{p.label}</p>
            <p className="mt-4 font-display text-6xl leading-none text-ivory md:text-8xl">{p.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
