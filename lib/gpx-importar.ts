/** Lee un GPX sin librerías y en tiempo lineal: solo sus puntos (track o ruta) y la altitud si la trae. */
import { elevationGain, movingAverage, totalDistance } from "./geo";

export interface GpxImportado { nombre: string; track: [number, number][][]; km: number; subidaM?: number; bajadaM?: number; }

const MAX_PUNTOS = 50_000;
const DIBUJADOS = 5_000;
const numero = (atributos: string, nombre: "lat" | "lon") => {
  const v = atributos.match(new RegExp(`\\b${nombre}\\s*=\\s*["']\\s*(-?\\d{1,3}(?:\\.\\d+)?)\\s*["']`))?.[1];
  return v === undefined ? NaN : Number(v);
};

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const NOMBRE = /<name>\s*(?:<!\[CDATA\[)?([^<\]]{1,120})/;

export function leerGpx(texto: string): GpxImportado {
  // Primero el nombre del recorrido: el de un punto suelto (una fuente, un bar) suele ir antes.
  const recorrido = texto.search(/<(?:trk|rte)\b/);
  const hallado = (recorrido < 0 ? null : texto.slice(recorrido).match(NOMBRE)) ?? texto.match(NOMBRE);
  const nombre = hallado?.[1]?.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTIDADES[e]!).trim() || "Ruta importada";
  const tramos: { puntos: [number, number][]; alturas: number[] }[] = [];
  let total = 0, conAltura = 0;
  for (const resto of texto.split(/<(?=trkseg\b|rte\b)/).slice(1)) {
    const bloque = resto.split(/<\/(?:trkseg|rte)>/, 1)[0]!;
    const tramo = { puntos: [] as [number, number][], alturas: [] as number[] };
    for (const punto of bloque.split(/<(?=(?:trkpt|rtept)\b)/).slice(1)) {
      const fin = punto.indexOf(">");
      if (fin < 0) continue;
      const lat = numero(punto.slice(0, fin), "lat"), lon = numero(punto.slice(0, fin), "lon");
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) continue;
      if (++total > MAX_PUNTOS) throw new Error("El recorrido tiene demasiados puntos (más de 50.000).");
      tramo.puntos.push([lat, lon]);
      const ele = punto.match(/<ele>\s*(-?\d{1,5}(?:\.\d+)?)\s*<\/ele>/)?.[1];
      if (ele !== undefined) { tramo.alturas.push(Number(ele)); conAltura++; }
    }
    if (tramo.puntos.length > 1) tramos.push(tramo);
  }
  if (!tramos.length) throw new Error("El fichero no tiene ningún recorrido que pueda leer.");
  const km = tramos.reduce((s, t) => s + totalDistance(t.puntos.map(([lat, lon]) => ({ lat, lon }))), 0) / 1000;
  // El desnivel se calcula tramo a tramo: entre tramos separados no hay camino.
  const desnivel = conAltura >= total * 0.9 ? tramos.reduce((s, t) => {
    if (t.alturas.length < 2) return s;
    const d = elevationGain(movingAverage(t.alturas, 3), 4);
    return { up: s.up + d.up, down: s.down + d.down };
  }, { up: 0, down: 0 }) : undefined;
  const salto = Math.ceil(total / DIBUJADOS);
  return {
    nombre,
    track: tramos.map((t) => salto > 1 ? t.puntos.filter((_, i) => i % salto === 0 || i === t.puntos.length - 1) : t.puntos),
    km: Math.round(km * 10) / 10,
    subidaM: desnivel && Math.round(desnivel.up),
    bajadaM: desnivel && Math.round(desnivel.down),
  };
}
