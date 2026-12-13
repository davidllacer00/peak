/**
 * Portada propia de cada ruta (la genera scripts/portadas.mjs). Las imágenes solo están en este
 * ordenador y su permiso de publicación no está comprobado: se enseñan únicamente con
 * NEXT_PUBLIC_PORTADAS_PROPIAS=1. Sin esa variable, la web usa las fotos con licencia.
 */
import portadas from "../data/portadas.json";
import type { FotoZona } from "./peak/fotos";

const ACTIVAS = process.env.NEXT_PUBLIC_PORTADAS_PROPIAS === "1";
const INDICE: Record<string, { fuente: string; sitio: string }> = portadas;

export function portadaDe(ruta: string | undefined, mini = false): FotoZona | undefined {
  const portada = ACTIVAS && ruta ? INDICE[ruta] : undefined;
  return portada && { url: `/portadas/${ruta}${mini ? "-mini" : ""}.webp`, archivo: portada.fuente, autor: portada.sitio, licencia: "permiso sin comprobar" };
}
