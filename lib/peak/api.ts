/** Traduce las respuestas de nuestra API (docs/api.md) a lo que pinta la web. */
import { DIFFICULTIES, type Difficulty, type RouteDetail, type RouteSummary } from "./types";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const record = (v: unknown) => (isRecord(v) ? v : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const text = (v: unknown) => (typeof v === "string" ? v : null);
const difficulty = (v: unknown): Difficulty | null => DIFFICULTIES.find((d) => d === v) ?? null;

/** GeoJSON va como [longitud, latitud]; el mapa quiere [latitud, longitud]. */
export function toTrack(geo: unknown): [number, number][][] {
  const g = record(geo);
  const lines = g.type === "MultiLineString" ? list(g.coordinates) : [g.coordinates];
  return lines.flatMap((line) => {
    const points = list(line).flatMap((p): [number, number][] => {
      const [lon, lat] = list(p).map(num);
      return lat != null && lon != null ? [[lat, lon]] : [];
    });
    return points.length > 0 ? [points] : [];
  });
}

export function toRoutes(data: unknown): RouteSummary[] {
  const body = record(data);
  if (body.ok !== true || !Array.isArray(body.rutas)) throw new Error("Formato inesperado en /api/routes");
  return body.rutas.flatMap((item): RouteSummary[] => {
    const r = record(item);
    const id = text(r.id);
    const name = text(r.nombre);
    const km = num(r.distancia_km);
    if (id === null || name === null || km === null) return [];
    const multiDay = km > 30 || /^GR[ -]?\d/i.test(name);
    return [{
      id, name, km, elevationGain: num(r.desnivel_pos_m), difficulty: difficulty(r.dificultad), province: text(r.provincia),
      ...(multiDay ? { multiDay } : {}),
    }];
  });
}

export function toRoute(data: unknown): RouteDetail {
  const body = record(data);
  const r = record(body.ruta);
  const metrics = record(r.metricas);
  const id = text(r.id);
  const name = text(r.nombre);
  const km = num(metrics.distancia_km);
  if (body.ok !== true || id === null || name === null || km === null) throw new Error("Formato inesperado en /api/route");
  return {
    id,
    name,
    km,
    elevationGain: num(metrics.desnivel_pos_m),
    difficulty: difficulty(record(r.dificultad).nivel),
    province: text(record(r.ubicacion).provincia),
    track: toTrack(body.track),
    durationMin: num(metrics.duracion_estimada_min) ?? undefined,
    maxElevation: num(metrics.altitud_max_m) ?? undefined,
    circular: typeof metrics.circular === "boolean" ? metrics.circular : undefined,
    verified: typeof record(r.calidad).verificada === "boolean" ? record(r.calidad).verificada === true : undefined,
    attribution: text(record(body.fuente).atribucion) ?? undefined,
    multiDay: km > 30 || /^GR[ -]?\d/i.test(name),
    tips: list(body.consejos).flatMap((c) => text(record(c).texto) ?? []),
  };
}

async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(path, { signal, headers: { "X-Canal": "web" } });
  if (!res.ok) throw new Error(`La API respondió ${res.status}`);
  return res.json();
}

/** Primero nuestra API; si la base de datos falla o está vacía, OpenStreetMap en directo. */
export async function getRoutes(signal?: AbortSignal): Promise<{ routes: RouteSummary[]; live: boolean }> {
  try {
    const routes = toRoutes(await getJson("/api/routes?por_pagina=50", signal));
    if (routes.length > 0) return { routes, live: false };
  } catch (e) {
    if (signal?.aborted) throw e;
  }
  const body = (await getJson("/api/vivo", signal)) as { rutas: RouteSummary[] };
  return { routes: body.rutas, live: true };
}

export const esIdRuta = (id: string) => /^(?:osm-[1-9]\d*|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.test(id);

export async function getRoute(id: string, signal?: AbortSignal): Promise<RouteDetail> {
  if (!esIdRuta(id)) throw new Error("Identificador de ruta inválido");
  const encoded = encodeURIComponent(id);
  if (id.startsWith("osm-")) return ((await getJson(`/api/vivo?id=${encoded}`, signal)) as { ruta: RouteDetail }).ruta;
  return toRoute(await getJson(`/api/route?id=${encoded}&incluir=track`, signal));
}
