/** Lee un GPX sin librerías: solo sus puntos (track o ruta) y la altitud si la trae. */
import { elevationGain, movingAverage, totalDistance } from "./geo";

export interface GpxImportado { nombre: string; track: [number, number][][]; km: number; subidaM?: number; bajadaM?: number; }

export function leerGpx(texto: string): GpxImportado {
  const nombre = texto.match(/<name>\s*(?:<!\[CDATA\[)?([^<\]]{1,120})/)?.[1]?.trim() ?? "Ruta importada";
  const bloques = texto.match(/<(trkseg|rte)\b[\s\S]*?<\/\1>/g) ?? [];
  const alturas: number[] = [];
  let puntosTotales = 0;
  const track = bloques.map((bloque) => [...bloque.matchAll(/<(trkpt|rtept)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g)].flatMap((m): [number, number][] => {
    const lat = Number(m[2]!.match(/\blat\s*=\s*["']([^"']+)/)?.[1]);
    const lon = Number(m[2]!.match(/\blon\s*=\s*["']([^"']+)/)?.[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return [];
    puntosTotales++;
    const ele = Number(m[4]?.match(/<ele>\s*([-\d.]+)/)?.[1]);
    if (Number.isFinite(ele)) alturas.push(ele);
    return [[lat, lon]];
  })).filter((t) => t.length > 1);
  if (!track.length) throw new Error("El fichero no tiene ningún recorrido que pueda leer.");
  const km = track.reduce((s, t) => s + totalDistance(t.map(([lat, lon]) => ({ lat, lon }))), 0) / 1000;
  const desnivel = alturas.length > 1 && alturas.length >= puntosTotales * 0.9 ? elevationGain(movingAverage(alturas, 3), 4) : undefined;
  return { nombre, track, km: Math.round(km * 10) / 10, subidaM: desnivel && Math.round(desnivel.up), bajadaM: desnivel && Math.round(desnivel.down) };
}
