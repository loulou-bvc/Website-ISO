import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Deux documents de 5 Mo maximum (permis, pièce d'identité) passent par la Server Action de réservation.
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
