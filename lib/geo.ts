/**
 * Utilidades geográficas puras (sin red ni BD), usadas por la ingesta de rutas.
 * Todas las distancias en metros salvo que el nombre diga lo contrario.
 */

export interface LatLon {
  lat: number;
  lon: number;
}

export interface TrackPoint extends LatLon {
  /** Elevación en metros sobre el nivel del mar; null si no se conoce. */
  ele: number | null;
}

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Distancia ortodrómica (haversine) entre dos puntos, en metros. */
export function haversine(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Distancias acumuladas (m) a lo largo de la polilínea; el primer valor es 0. */
export function cumulativeDistances(points: readonly LatLon[]): number[] {
  const out: number[] = [];
  let acc = 0;
  points.forEach((p, i) => {
    if (i > 0) acc += haversine(points[i - 1] as LatLon, p);
    out.push(acc);
  });
  return out;
}

export function totalDistance(points: readonly LatLon[]): number {
  const d = cumulativeDistances(points);
  return d.length ? (d[d.length - 1] as number) : 0;
}

/** Elimina puntos consecutivos duplicados o separados menos de `minGapM`. */
export function dedupe<T extends LatLon>(points: readonly T[], minGapM = 0.5): T[] {
  const out: T[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || haversine(last, p) >= minGapM) out.push(p);
  }
  return out;
}

/**
 * Une varios segmentos (p. ej. los trkseg de un GPX exportado de una relación OSM,
 * que pueden venir desordenados o invertidos) en una sola línea, encadenando
 * por el extremo más cercano. Devuelve también los saltos que no se pudieron cerrar.
 */
export function chainSegments<T extends LatLon>(
  segments: readonly (readonly T[])[],
): { points: T[]; gapsM: number[] } {
  const pending = segments.filter((s) => s.length > 0).map((s) => [...s]);
  if (pending.length === 0) return { points: [], gapsM: [] };

  // Empieza por el segmento más largo para no arrancar en un ramal suelto.
  pending.sort((a, b) => totalDistance(b) - totalDistance(a));
  const first = pending.shift() as T[];
  let line: T[] = first;
  const gapsM: number[] = [];

  while (pending.length > 0) {
    const head = line[0] as T;
    const tail = line[line.length - 1] as T;
    let best = { idx: 0, dist: Infinity, atTail: true, reverse: false };
    pending.forEach((seg, idx) => {
      const s0 = seg[0] as T;
      const s1 = seg[seg.length - 1] as T;
      const options = [
        { dist: haversine(tail, s0), atTail: true, reverse: false },
        { dist: haversine(tail, s1), atTail: true, reverse: true },
        { dist: haversine(head, s1), atTail: false, reverse: false },
        { dist: haversine(head, s0), atTail: false, reverse: true },
      ];
      for (const o of options) if (o.dist < best.dist) best = { idx, ...o };
    });
    const [seg] = pending.splice(best.idx, 1) as [T[]];
    const oriented = best.reverse ? [...seg].reverse() : seg;
    if (best.dist > 50) gapsM.push(Math.round(best.dist));
    line = best.atTail ? [...line, ...oriented] : [...oriented, ...line];
  }
  return { points: line, gapsM };
}

/**
 * Remuestrea la línea a intervalos regulares de `stepM` metros (interpolación lineal,
 * también de la elevación si existe). Útil para pedir elevaciones a un MDT y para
 * calcular pendientes con muestreo homogéneo.
 */
export function resample(points: readonly TrackPoint[], stepM: number): (TrackPoint & { distM: number })[] {
  if (points.length === 0) return [];
  const cum = cumulativeDistances(points);
  const total = cum[cum.length - 1] as number;
  const out: (TrackPoint & { distM: number })[] = [];
  let j = 0;
  for (let d = 0; d <= total; d += stepM) {
    while (j < cum.length - 2 && (cum[j + 1] as number) < d) j++;
    const a = points[j] as TrackPoint;
    const b = (points[j + 1] ?? a) as TrackPoint;
    const segLen = (cum[j + 1] ?? cum[j] ?? 0) - (cum[j] ?? 0);
    const t = segLen > 0 ? (d - (cum[j] as number)) / segLen : 0;
    out.push({
      lat: a.lat + (b.lat - a.lat) * t,
      lon: a.lon + (b.lon - a.lon) * t,
      ele: a.ele !== null && b.ele !== null ? a.ele + (b.ele - a.ele) * t : (a.ele ?? b.ele),
      distM: d,
    });
  }
  const last = points[points.length - 1] as TrackPoint;
  if ((out[out.length - 1]?.distM ?? 0) < total) out.push({ ...last, distM: total });
  return out;
}

/** Media móvil centrada (ventana impar). Suaviza el ruido de elevación del GPS/MDT. */
export function movingAverage(values: readonly number[], window: number): number[] {
  const half = Math.max(0, Math.floor(window / 2));
  return values.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let k = Math.max(0, i - half); k <= Math.min(values.length - 1, i + half); k++) {
      sum += values[k] as number;
      n++;
    }
    return sum / n;
  });
}

/**
 * Desnivel acumulado con histéresis: solo cuenta una subida/bajada cuando el cambio
 * respecto al último punto de referencia supera `thresholdM`. Evita que el "serrucho"
 * del GPS infle el desnivel (un GPX crudo puede duplicarlo).
 */
export function elevationGain(elevations: readonly number[], thresholdM: number): { up: number; down: number } {
  let up = 0;
  let down = 0;
  let ref = elevations[0];
  if (ref === undefined) return { up: 0, down: 0 };
  for (const e of elevations) {
    const delta = e - ref;
    if (delta >= thresholdM) {
      up += delta;
      ref = e;
    } else if (delta <= -thresholdM) {
      down += -delta;
      ref = e;
    }
  }
  return { up, down };
}

/**
 * Detecta si la ruta es circular: inicio y fin a menos de max(250 m, 2 % de la longitud),
 * con un techo de 600 m.
 */
export function isCircular(points: readonly LatLon[], totalM: number): boolean {
  if (points.length < 2) return false;
  const gap = haversine(points[0] as LatLon, points[points.length - 1] as LatLon);
  const tolerance = Math.min(600, Math.max(250, totalM * 0.02));
  return gap <= tolerance;
}

/** Proyección equirectangular local a metros (suficiente para tramos de pocos km). */
function toLocalXY(p: LatLon, origin: LatLon): { x: number; y: number } {
  const x = toRad(p.lon - origin.lon) * Math.cos(toRad(origin.lat)) * EARTH_RADIUS_M;
  const y = toRad(p.lat - origin.lat) * EARTH_RADIUS_M;
  return { x, y };
}

function perpendicularDistance(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Simplificación Douglas–Peucker (iterativa) con tolerancia en metros. */
export function simplify<T extends LatLon>(points: readonly T[], toleranceM: number): T[] {
  if (points.length <= 2) return [...points];
  const origin = points[0] as T;
  const xy = points.map((p) => toLocalXY(p, origin));
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop() as [number, number];
    let maxD = 0;
    let idx = -1;
    for (let i = start + 1; i < end; i++) {
      const d = perpendicularDistance(xy[i]!, xy[start]!, xy[end]!);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx !== -1 && maxD > toleranceM) {
      keep[idx] = 1;
      stack.push([start, idx], [idx, end]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

/** Pendiente máxima (%) medida en ventanas de `windowM` metros sobre un perfil remuestreado. */
export function maxGradePct(profile: readonly { distM: number; ele: number }[], windowM: number): number {
  let max = 0;
  let j = 0;
  for (let i = 0; i < profile.length; i++) {
    const pi = profile[i]!;
    while (j < profile.length - 1 && profile[j]!.distM - pi.distM < windowM) j++;
    const pj = profile[j]!;
    const dist = pj.distM - pi.distM;
    if (dist >= windowM * 0.8) max = Math.max(max, Math.abs((pj.ele - pi.ele) / dist) * 100);
  }
  return max;
}

/** Rumbo inicial (0–360°) de a hacia b. */
export function bearing(a: LatLon, b: LatLon): number {
  const y = Math.sin(toRad(b.lon - a.lon)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Duración estimada (min) con el criterio MIDE (Montaña Segura / FEDME):
 * horizontal a 4 km/h, subida 400 m/h, bajada 600 m/h; se suma el mayor de
 * (tiempo horizontal, tiempo vertical) más la mitad del menor. Sin paradas.
 */
export function mideDurationMin(distanceKm: number, upM: number, downM: number): number {
  const tH = distanceKm / 4;
  const tV = upM / 400 + downM / 600;
  return Math.round((Math.max(tH, tV) + Math.min(tH, tV) / 2) * 60);
}

/** Bounding box [minLon, minLat, maxLon, maxLat]. */
export function bbox(points: readonly LatLon[]): [number, number, number, number] {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const p of points) {
    minLon = Math.min(minLon, p.lon);
    minLat = Math.min(minLat, p.lat);
    maxLon = Math.max(maxLon, p.lon);
    maxLat = Math.max(maxLat, p.lat);
  }
  return [minLon, minLat, maxLon, maxLat];
}

/** WKT de una LineString (lon lat), para PostGIS. */
export function toLineStringWkt(points: readonly LatLon[]): string {
  return `SRID=4326;LINESTRING(${points.map((p) => `${p.lon.toFixed(6)} ${p.lat.toFixed(6)}`).join(",")})`;
}

export function toPointWkt(p: LatLon): string {
  return `SRID=4326;POINT(${p.lon.toFixed(6)} ${p.lat.toFixed(6)})`;
}

/**
 * Une los tramos. Si quedan huecos grandes, se queda con el trozo seguido más largo
 * cuando es casi toda la ruta (≥ 80 %); si no, null: las medidas no serían fiables.
 */
export function unirRecorrido(tramos: LatLon[][]): LatLon[] | null {
  const { points } = chainSegments(tramos);
  const trozos: LatLon[][] = [[]];
  for (const p of points) {
    const actual = trozos[trozos.length - 1]!;
    const previo = actual[actual.length - 1];
    if (previo && totalDistance([previo, p]) > 500) trozos.push([p]);
    else actual.push(p);
  }
  const largo = [...trozos].sort((x, y) => totalDistance(y) - totalDistance(x))[0]!;
  const total = trozos.reduce((suma, t) => suma + totalDistance(t), 0);
  return largo.length > 1 && totalDistance(largo) >= total * 0.8 ? largo : null;
}
