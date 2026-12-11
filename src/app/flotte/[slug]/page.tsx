import { notFound } from "next/navigation";
import { VehicleViewer } from "@/components/vehicle/VehicleViewer";
import { getFleet, getVehicle } from "@/lib/vehicles/queries";

export async function generateStaticParams() {
  return (await getFleet()).map((v) => ({ slug: v.slug }));
}

export default async function VehiclePage({ params }: PageProps<"/flotte/[slug]">) {
  const vehicle = await getVehicle((await params).slug);
  if (!vehicle) notFound();
  return (
    <section className="relative h-svh w-full">
      <VehicleViewer vehicle={vehicle} />
    </section>
  );
}
