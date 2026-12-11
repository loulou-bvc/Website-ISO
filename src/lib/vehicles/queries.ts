import { cacheLife, cacheTag } from "next/cache";
import { getVehicleSource } from "./source";
import type { Vehicle } from "./types";

export async function getFleet(): Promise<Vehicle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("vehicles");
  return getVehicleSource().list();
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("vehicles");
  return getVehicleSource().bySlug(slug);
}
