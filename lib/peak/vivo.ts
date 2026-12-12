/**
 * Rutas consultadas EN DIRECTO a Waymarked Trails (datos de OpenStreetMap, ODbL).
 * No guarda ficheros ni usa la base de datos: solo una copia en memoria durante un día.
 * Es el respaldo de la web mientras el catálogo de Supabase no esté cargado.
 */
import catalogo from "../../data/catalogo-rutas.json";
import candidatas from "../../data/meta/_candidatas.json";
import type { LatLon } from "../geo";
import type { RouteDetail, RouteSummary } from "./types";

const API = "https://hiking.waymarkedtrails.org/api/v1/details/relation";
const UN_DIA = 24 * 60 * 60 * 1000;
const R = 6378137;

type Entrada = { osm_relation_id: number; zona: string; nombre: string };

const elegidas: Entrada[] = catalogo.map((c) => ({ osm_relation_id: c.osm_relation_id, zona: c.zona, nombre: c.nombre_esperado }));

/**
 * Relaciones con más del 20 % del recorrido fuera de la Comunitat Valenciana
 * (comparado con el límite de OpenStreetMap el 12/12/2026).
 */
const FUERA = new Set([
  318027, 377767, 4613591, 7690403, 8054999, 9641216, 10866496, 10866585,
  11267649, 11295605, 17294053, 20381043, 20391340, 20391341,
]);

/** Las elegidas por el equipo y, detrás, el resto de candidatas. */
const entradas: Entrada[] = [
  ...elegidas,
  ...candidatas
    .filter((c) => !FUERA.has(c.osm_relation_id) && !elegidas.some((e) => e.osm_relation_id === c.osm_relation_id))
    .map((c) => ({ osm_relation_id: c.osm_relation_id, zona: c.zona, nombre: c.nombre ?? c.ref ?? "Ruta sin nombre" })),
];

/** Por debajo de MIN_KM son tramos sueltos; por encima de MAX_KM_DIA ya no se hace en un día. */
const MIN_KM = 1;
const MAX_KM_DIA = 30;

type Ficha = { ref?: string; name?: string; route?: { length?: number; main?: unknown } };

async function ficha(id: number): Promise<Ficha> {
  const res = await fetch(`${API}/${id}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
    headers: { "User-Agent": "asesor-rutas-senderismo/0.1 (practica master)" },
  });
  if (!res.ok) throw new Error(`Waymarked Trails ${id}: HTTP ${res.status}`);
  return (await res.json()) as Ficha;
}

// Para el listado se guarda solo el resumen: los recorridos largos pesan demasiado.
const cache = new Map<number, { hasta: number; ruta: RouteSummary }>();

/** Las coordenadas llegan en Web Mercator (metros). */
export function toLatLon(x: number, y: number): LatLon {
  return { lat: (Math.atan(Math.sinh(y / R)) * 180) / Math.PI, lon: ((x / R) * 180) / Math.PI };
}

/** Recoge los tramos del recorrido principal, estén anidados como estén. */
export function segmentos(node: unknown): LatLon[][] {
  if (Array.isArray(node)) return node.flatMap(segmentos);
  if (typeof node !== "object" || node === null) return [];
  const { geometry } = node as { geometry?: { coordinates?: [number, number][] } };
  if (geometry?.coordinates) return [geometry.coordinates.map(([x, y]) => toLatLon(x, y))];
  return Object.values(node).flatMap(segmentos);
}

function resumen(entrada: Entrada, f: Ficha): RouteSummary {
  const nombre = f.name ?? entrada.nombre;
  const km = Math.round((f.route?.length ?? 0) / 100) / 10;
  return {
    id: `osm-${entrada.osm_relation_id}`,
    name: f.ref && !nombre.includes(f.ref) ? `${f.ref} · ${nombre}` : nombre,
    km,
    elevationGain: null,
    difficulty: null,
    province: entrada.zona,
    multiDay: Boolean(f.ref?.startsWith("GR")) || km > MAX_KM_DIA,
  };
}

async function enListado(entrada: Entrada): Promise<RouteSummary> {
  const guardada = cache.get(entrada.osm_relation_id);
  if (guardada && guardada.hasta > Date.now()) return guardada.ruta;
  const ruta = resumen(entrada, await ficha(entrada.osm_relation_id));
  cache.set(entrada.osm_relation_id, { hasta: Date.now() + UN_DIA, ruta });
  return ruta;
}

export async function vivoRoutes(): Promise<RouteSummary[]> {
  const rutas: RouteSummary[] = [];
  // De ocho en ocho, para no abusar de un servicio gratuito.
  for (let i = 0; i < entradas.length; i += 8) {
    const tanda = await Promise.allSettled(entradas.slice(i, i + 8).map(enListado));
    rutas.push(...tanda.flatMap((r) => (r.status === "fulfilled" && r.value.km >= MIN_KM ? [r.value] : [])));
  }
  return rutas;
}

/** null si el id no es de nuestro catálogo. */
export async function vivoRoute(id: string): Promise<RouteDetail | null> {
  const entrada = entradas.find((c) => `osm-${c.osm_relation_id}` === id);
  if (!entrada) return null;
  const f = await ficha(entrada.osm_relation_id);
  const track = segmentos(f.route?.main).map((tramo) => tramo.map((p): [number, number] => [p.lat, p.lon]));
  return { ...resumen(entrada, f), track, tips: [] };
}
