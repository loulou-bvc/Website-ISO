"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Vehicle } from "@/lib/vehicles/types";
import { VehicleCard } from "./VehicleCard";

export function FleetGrid({ vehicles }: { vehicles: Vehicle[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {vehicles.map((v, i) => (
        <motion.div
          key={v.slug}
          initial={reduce ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, delay: (i % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <VehicleCard vehicle={v} priority={i < 2} />
        </motion.div>
      ))}
    </div>
  );
}
