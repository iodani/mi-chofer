import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mi Chofer · Traslados Privados y Ejecutivos",
    short_name: "Mi Chofer",
    description:
      "Reserva tu traslado ejecutivo con conductor privado de confianza, confirmación directa y agenda en Google Calendar.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#F97316",
    icons: [
      { src: "/api/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/api/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
