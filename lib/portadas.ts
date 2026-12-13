/**
 * Portada propia de cada ruta (la genera scripts/portadas.mjs). Su permiso de publicación no está
 * comprobado. Con NEXT_PUBLIC_PORTADAS_PROPIAS=0 la web vuelve a las fotos con licencia.
 */
import portadas from "../data/portadas.json";
import type { FotoZona } from "./peak/fotos";

const ACTIVAS = process.env.NEXT_PUBLIC_PORTADAS_PROPIAS !== "0";
const INDICE: Record<string, { fuente: string; sitio: string }> = portadas;

export function portadaDe(ruta: string | undefined, mini = false): FotoZona | undefined {
  const portada = ACTIVAS && ruta ? INDICE[ruta] : undefined;
  return portada && { url: `/portadas/${ruta}${mini ? "-mini" : ""}.webp`, archivo: portada.fuente, autor: portada.sitio, licencia: "permiso sin comprobar" };
}
