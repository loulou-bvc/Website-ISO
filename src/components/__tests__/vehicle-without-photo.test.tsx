import { render, screen } from "@testing-library/react";
import { VehicleCard } from "@/components/fleet/VehicleCard";
import { ImageFallback } from "@/components/vehicle/ImageFallback";
import { FLEET } from "@/data/fleet";
import type { Vehicle } from "@/lib/vehicles/types";

// Cas réel côté Supabase : la colonne photos vaut '{}' par défaut.
const noPhotos: Vehicle = { ...FLEET[5], photos: [] };

test("carte du catalogue sans photo : visuel de remplacement, pas d'image cassée", () => {
  render(<VehicleCard vehicle={noPhotos} />);
  expect(screen.getByText("Visuel indisponible")).toBeInTheDocument();
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText("G 63")).toBeInTheDocument();
});

test("repli du visualiseur sans photo : visuel de remplacement", () => {
  render(<ImageFallback vehicle={noPhotos} />);
  expect(screen.getByTestId("viewer-fallback")).toHaveTextContent("Visuel indisponible");
  expect(screen.queryByRole("img")).toBeNull();
});
