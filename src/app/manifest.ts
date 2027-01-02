import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Brin - Contabilidad",
    short_name: "Brin",
    description: "Sistema contable automatizado",
    start_url: "/",
    display: "standalone",
    background_color: "#03100e",
    theme_color: "#03100e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
