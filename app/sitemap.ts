import type { MetadataRoute } from "next";
import { SITE } from "@/lib/peak/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/que-es", "/rutas"].map((ruta) => ({ url: `${SITE.url}${ruta}`, changeFrequency: "monthly", priority: ruta ? 0.7 : 1 }));
}
