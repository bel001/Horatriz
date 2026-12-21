import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";

// Permite instalar Horatriz en la pantalla de inicio del celular.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Horatriz · Generador de horarios universitarios",
    short_name: SITIO.nombre,
    description: SITIO.descripcion,
    start_url: "/",
    display: "standalone",
    lang: "es-PE",
    background_color: "#f7f8fe",
    theme_color: "#494ae0",
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/logo.png", sizes: "800x800", type: "image/png" },
    ],
  };
}
