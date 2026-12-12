import { z } from "zod";

/**
 * Acceso a OpenStreetMap: Overpass API, API de OSM y exportación GPX de Waymarked Trails.
 * Datos © colaboradores de OpenStreetMap, licencia ODbL 1.0 → atribución obligatoria.
 */

export const OSM_LICENSE = "ODbL 1.0";
export const OSM_ATTRIBUTION = "© colaboradores de OpenStreetMap (ODbL). Track vía Waymarked Trails.";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const userAgent = () =>
  `asesor-rutas-senderismo/0.1 (practica master; contacto: ${process.env.OSM_CONTACT ?? "sin-contacto"})`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url: string, init: RequestInit, label: string): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { "User-Agent": userAgent(), ...(init.headers ?? {}) } });
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`${label}: HTTP ${res.status}`);
        await sleep(3000 * (attempt + 1));
        continue;
      }
      throw new Error(`${label}: HTTP ${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
    } catch (e) {
      lastErr = e;
      await sleep(2000 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export const OverpassElementSchema = z.object({
  type: z.enum(["node", "way", "relation"]),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  bounds: z
    .object({ minlat: z.number(), minlon: z.number(), maxlat: z.number(), maxlon: z.number() })
    .optional(),
  tags: z.record(z.string(), z.string()).optional(),
  geometry: z.array(z.object({ lat: z.number(), lon: z.number() }).nullable()).optional(),
  members: z
    .array(
      z.object({
        type: z.string(),
        ref: z.number(),
        role: z.string(),
        geometry: z.array(z.object({ lat: z.number(), lon: z.number() }).nullable()).optional(),
      }),
    )
    .optional(),
});
export type OverpassElement = z.infer<typeof OverpassElementSchema>;

export async function overpass(query: string): Promise<OverpassElement[]> {
  let lastErr: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithRetry(
        endpoint,
        {
          method: "POST",
          body: new URLSearchParams({ data: query }),
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        },
        "Overpass",
      );
      const body = z.object({ elements: z.array(OverpassElementSchema) }).parse(await res.json());
      return body.elements;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Etiquetas de una relación desde la API oficial de OSM. */
export async function fetchRelationTags(id: number): Promise<Record<string, string>> {
  const res = await fetchWithRetry(
    `https://api.openstreetmap.org/api/0.6/relation/${id}.json`,
    {},
    `OSM relación ${id}`,
  );
  const body = z
    .object({ elements: z.array(z.object({ tags: z.record(z.string(), z.string()).optional() })) })
    .parse(await res.json());
  return body.elements[0]?.tags ?? {};
}

/** GPX de una relación de senderismo exportado por Waymarked Trails (geometría OSM ordenada). */
export async function fetchWaymarkedGpx(id: number): Promise<string> {
  const res = await fetchWithRetry(
    `https://hiking.waymarkedtrails.org/api/v1/details/relation/${id}/geometry/gpx`,
    {},
    `Waymarked GPX ${id}`,
  );
  const text = await res.text();
  if (!text.includes("<gpx")) throw new Error(`Waymarked ${id}: la respuesta no es un GPX`);
  return text;
}

/** Alternativa sin Waymarked: geometría de los ways de la relación vía Overpass, como GPX con un trkseg por way. */
export async function fetchRelationGpxFromOverpass(id: number, name: string): Promise<string> {
  const els = await overpass(`[out:json][timeout:60];relation(${id});out geom;`);
  const rel = els.find((e) => e.type === "relation");
  if (!rel?.members) throw new Error(`Overpass: relación ${id} sin miembros`);
  const segs = rel.members
    .filter((m) => m.type === "way" && m.geometry && !["platform", "stop"].includes(m.role))
    .map((m) => (m.geometry ?? []).filter((p): p is { lat: number; lon: number } => p !== null));
  const trk = segs
    .map((s) => `<trkseg>${s.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"/>`).join("")}</trkseg>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="overpass" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${name.replace(/[<&>]/g, "")}</name>${trk}</trk></gpx>`;
}
