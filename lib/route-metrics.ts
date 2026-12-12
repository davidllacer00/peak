import {
  chainSegments,
  dedupe,
  elevationGain,
  isCircular,
  maxGradePct,
  mideDurationMin,
  movingAverage,
  resample,
  simplify,
  totalDistance,
  type LatLon,
  type TrackPoint,
} from "./geo";
import type { ParsedGpx } from "./gpx";

/** Proveedor de elevaciones (p. ej. Open-Meteo / Copernicus DEM 90 m). */
export type ElevationProvider = (points: readonly LatLon[]) => Promise<number[]>;

export interface ProfilePoint {
  orden: number;
  lat: number;
  lon: number;
  elevacion_m: number;
  distancia_acumulada_km: number;
  /** Pendiente hasta el siguiente punto del perfil, en % (positiva = sube). */
  pendiente_pct: number | null;
}

export interface RouteMetrics {
  distancia_km: number;
  desnivel_pos_m: number;
  desnivel_neg_m: number;
  altitud_min_m: number;
  altitud_max_m: number;
  pendiente_media_pct: number;
  pendiente_max_pct: number;
  duracion_estimada_min: number;
  circular: boolean;
  inicio: LatLon;
  fin: LatLon;
  /** Track simplificado (Douglas–Peucker) para guardar en PostGIS. */
  track: TrackPoint[];
  perfil: ProfilePoint[];
  elevacion_fuente: "gpx" | "open-meteo-dem";
  /** Avisos de calidad (saltos entre segmentos, pocos puntos...). */
  avisos: string[];
}

export interface MetricsOptions {
  /** Umbral de histéresis para desnivel con elevación de GPS (m). */
  gpsThresholdM?: number;
  /** Umbral de histéresis para elevación de MDT (m); el MDT es menos ruidoso. */
  demThresholdM?: number;
  /** Máximo de puntos del perfil guardado en ruta_puntos. */
  maxProfilePoints?: number;
}

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

export async function computeRouteMetrics(
  gpx: ParsedGpx,
  getElevations: ElevationProvider,
  opts: MetricsOptions = {},
): Promise<RouteMetrics> {
  const { gpsThresholdM = 5, demThresholdM = 2, maxProfilePoints = 400 } = opts;
  const avisos: string[] = [];

  const { points: chained, gapsM } = chainSegments(gpx.segments);
  if (gapsM.length > 0) {
    avisos.push(`El track tiene ${gapsM.length} salto(s) entre segmentos (${gapsM.join(", ")} m); revisar geometría.`);
  }
  const points = dedupe(chained);
  if (points.length < 10) avisos.push(`Track con muy pocos puntos (${points.length}).`);

  const distanceM = totalDistance(points);
  const useGps = gpx.hasElevation;

  // Muestreo homogéneo: 20 m con elevación GPS; 50 m al pedir un MDT de ~90 m de resolución.
  const sampled = resample(points, useGps ? 20 : 50);
  let elevations: number[];
  if (useGps) {
    elevations = sampled.map((p) => p.ele ?? NaN);
  } else {
    elevations = await getElevations(sampled);
    if (elevations.length !== sampled.length) throw new Error("El proveedor de elevación devolvió un número de puntos distinto");
  }
  if (elevations.some((e) => !Number.isFinite(e))) {
    // Rellena huecos aislados con el valor válido anterior/siguiente.
    let last = elevations.find((e) => Number.isFinite(e));
    if (last === undefined) throw new Error("No hay ninguna elevación válida para la ruta");
    elevations = elevations.map((e) => (Number.isFinite(e) ? (last = e) : (last as number)));
    avisos.push("Había puntos sin elevación; se han rellenado con el valor vecino.");
  }

  const smoothed = movingAverage(elevations, useGps ? 5 : 3);
  const { up, down } = elevationGain(smoothed, useGps ? gpsThresholdM : demThresholdM);
  const profileFull = sampled.map((p, i) => ({ ...p, ele: smoothed[i] as number }));

  // Perfil reducido para ruta_puntos: un punto cada ≥100 m y como mucho maxProfilePoints.
  const stepM = Math.max(100, distanceM / maxProfilePoints);
  const perfilRaw: typeof profileFull = [];
  let nextAt = 0;
  for (const p of profileFull) {
    if (p.distM >= nextAt) {
      perfilRaw.push(p);
      nextAt += stepM;
    }
  }
  const lastFull = profileFull[profileFull.length - 1];
  if (lastFull && perfilRaw[perfilRaw.length - 1] !== lastFull) perfilRaw.push(lastFull);

  const perfil: ProfilePoint[] = perfilRaw.map((p, i) => {
    const next = perfilRaw[i + 1];
    const dist = next ? next.distM - p.distM : 0;
    return {
      orden: i,
      lat: round(p.lat, 6),
      lon: round(p.lon, 6),
      elevacion_m: round(p.ele, 1),
      distancia_acumulada_km: round(p.distM / 1000, 3),
      pendiente_pct: next && dist > 0 ? round(((next.ele - p.ele) / dist) * 100, 1) : null,
    };
  });

  const distancia_km = round(distanceM / 1000, 2);
  const desnivel_pos_m = Math.round(up);
  const desnivel_neg_m = Math.round(down);

  return {
    distancia_km,
    desnivel_pos_m,
    desnivel_neg_m,
    altitud_min_m: Math.round(Math.min(...smoothed)),
    altitud_max_m: Math.round(Math.max(...smoothed)),
    pendiente_media_pct: distanceM > 0 ? round(((up + down) / distanceM) * 100, 1) : 0,
    pendiente_max_pct: round(maxGradePct(profileFull, 200), 1),
    duracion_estimada_min: mideDurationMin(distancia_km, desnivel_pos_m, desnivel_neg_m),
    circular: isCircular(points, distanceM),
    inicio: points[0] as LatLon,
    fin: points[points.length - 1] as LatLon,
    track: simplify(
      // Guardamos el track con la elevación suavizada más cercana si venía del GPS.
      points,
      8,
    ),
    perfil,
    elevacion_fuente: useGps ? "gpx" : "open-meteo-dem",
    avisos,
  };
}
