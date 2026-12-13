/** Lee un GPX sin librerías y en tiempo lineal: solo sus puntos (track o ruta) y la altitud si la trae. */
import { cumulativeDistances, elevationGain, movingAverage } from "./geo";

export interface GpxImportado {
  nombre: string;
  track: [number, number][][];
  km: number;
  subidaM?: number;
  bajadaM?: number;
  altitudM?: number;
  minutos?: number;
  fecha?: string;
  perfiles?: [number, number][][];
}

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
  interface Tramo { puntos: [number, number][]; alturas: (number | undefined)[]; tiempos: number[] }
  const tramos: Tramo[] = [];
  let total = 0, conAltura = 0;
  for (const resto of texto.split(/<(?=trkseg\b|rte\b)/).slice(1)) {
    const bloque = resto.split(/<\/(?:trkseg|rte)>/, 1)[0]!;
    const tramo: Tramo = { puntos: [], alturas: [], tiempos: [] };
    for (const punto of bloque.split(/<(?=(?:trkpt|rtept)\b)/).slice(1)) {
      const fin = punto.indexOf(">");
      if (fin < 0) continue;
      const lat = numero(punto.slice(0, fin), "lat"), lon = numero(punto.slice(0, fin), "lon");
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) continue;
      if (++total > MAX_PUNTOS) throw new Error("El recorrido tiene demasiados puntos (más de 50.000).");
      tramo.puntos.push([lat, lon]);
      const cierre = punto.search(/<\/(?:trkpt|rtept)>/);
      const contenido = punto[fin - 1] === "/" || cierre < 0 ? "" : punto.slice(fin + 1, cierre);
      const ele = contenido.match(/<ele>\s*(-?\d{1,5}(?:\.\d+)?)\s*<\/ele>/)?.[1];
      tramo.alturas.push(ele === undefined ? undefined : Number(ele));
      const instante = contenido.match(/<time>\s*([^<]+?)\s*<\/time>/)?.[1];
      tramo.tiempos.push(instante && /(?:Z|[+-]\d{2}:\d{2})$/i.test(instante) ? Date.parse(instante) : NaN);
    }
    if (tramo.puntos.length > 1) {
      tramos.push(tramo);
      conAltura += tramo.alturas.filter((altura) => altura !== undefined).length;
    }
  }
  if (!tramos.length) throw new Error("El fichero no tiene ningún recorrido que pueda leer.");
  const distancias = tramos.map(({ puntos }) => cumulativeDistances(puntos.map(([lat, lon]) => ({ lat, lon }))));
  const km = distancias.reduce((s, d) => s + (d.at(-1) ?? 0), 0) / 1000;
  // El desnivel se calcula tramo a tramo: entre tramos separados no hay camino.
  const desnivel = conAltura >= tramos.reduce((s, t) => s + t.puntos.length, 0) * 0.9 ? tramos.reduce((s, t) => {
    const alturas = t.alturas.filter((altura) => altura !== undefined);
    if (alturas.length < 2) return s;
    const d = elevationGain(movingAverage(alturas, 3), 4);
    return { up: s.up + d.up, down: s.down + d.down };
  }, { up: 0, down: 0 }) : undefined;
  const salto = Math.ceil(total / DIBUJADOS);
  const dibujar = (i: number, longitud: number) => i % salto === 0 || i === longitud - 1;
  const perfiles = tramos.flatMap(({ alturas }, tramo) => {
    if (alturas.some((altura) => altura === undefined)) return [];
    return [alturas.flatMap((altura, i): [number, number][] =>
      dibujar(i, alturas.length) && altura !== undefined ? [[distancias[tramo]![i]! / 1000, altura]] : [])];
  });
  const alturas = tramos.flatMap((t) => t.alturas.filter((altura) => altura !== undefined));
  const inicio = tramos[0]!.tiempos[0]!;
  const fin = tramos.at(-1)!.tiempos.at(-1)!;
  const tiemposOrdenados = tramos.every(({ tiempos }, i) => {
    const primero = tiempos[0]!, ultimo = tiempos.at(-1)!;
    return ultimo >= primero && (i === 0 || primero >= tramos[i - 1]!.tiempos.at(-1)!);
  });
  return {
    nombre,
    track: tramos.map((t) => salto > 1 ? t.puntos.filter((_, i) => i % salto === 0 || i === t.puntos.length - 1) : t.puntos),
    km: Math.round(km * 10) / 10,
    subidaM: desnivel && Math.round(desnivel.up),
    bajadaM: desnivel && Math.round(desnivel.down),
    altitudM: alturas.length ? Math.max(...alturas) : undefined,
    perfiles: perfiles.length ? perfiles : undefined,
    minutos: tiemposOrdenados ? Math.round((fin - inicio) / 60_000) : undefined,
    fecha: Number.isFinite(inicio) ? new Date(inicio).toISOString().slice(0, 10) : undefined,
  };
}
