import { XMLParser } from "fast-xml-parser";
import type { TrackPoint } from "./geo";

export interface ParsedGpx {
  name: string | null;
  description: string | null;
  /** Segmentos tal como vienen en el fichero (trkseg o rte). */
  segments: TrackPoint[][];
  hasElevation: boolean;
  /** Waypoints sueltos (wpt) con nombre, si los trae. */
  waypoints: { lat: number; lon: number; name: string | null; type: string | null }[];
}

type XmlNode = Record<string, unknown>;

const asArray = <T>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

const text = (v: unknown): string | null => {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object" && "#text" in v) return text((v as XmlNode)["#text"]);
  return null;
};

function toPoint(node: XmlNode): TrackPoint | null {
  const lat = Number(node["@_lat"]);
  const lon = Number(node["@_lon"]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const rawEle = node["ele"];
  const ele = rawEle === undefined || rawEle === "" ? null : Number(text(rawEle));
  return { lat, lon, ele: ele !== null && Number.isFinite(ele) ? ele : null };
}

/** Parsea un GPX 1.0/1.1 (tracks, rutas y waypoints). Lanza si no hay geometría. */
export function parseGpx(xml: string): ParsedGpx {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", removeNSPrefix: true });
  const doc = parser.parse(xml) as XmlNode;
  const gpx = doc["gpx"] as XmlNode | undefined;
  if (!gpx) throw new Error("El fichero no es un GPX válido (falta <gpx>)");

  const segments: TrackPoint[][] = [];
  const trks = asArray(gpx["trk"] as XmlNode | XmlNode[] | undefined);
  for (const trk of trks) {
    for (const seg of asArray(trk["trkseg"] as XmlNode | XmlNode[] | undefined)) {
      const pts = asArray(seg["trkpt"] as XmlNode | XmlNode[] | undefined)
        .map(toPoint)
        .filter((p): p is TrackPoint => p !== null);
      if (pts.length > 1) segments.push(pts);
    }
  }
  for (const rte of asArray(gpx["rte"] as XmlNode | XmlNode[] | undefined)) {
    const pts = asArray(rte["rtept"] as XmlNode | XmlNode[] | undefined)
      .map(toPoint)
      .filter((p): p is TrackPoint => p !== null);
    if (pts.length > 1) segments.push(pts);
  }
  if (segments.length === 0) throw new Error("El GPX no contiene tracks ni rutas con puntos");

  const all = segments.flat();
  const withEle = all.filter((p) => p.ele !== null).length;
  const metadata = (gpx["metadata"] as XmlNode | undefined) ?? {};
  const firstTrk = trks[0] ?? {};

  return {
    name: text(firstTrk["name"]) ?? text(metadata["name"]),
    description: text(firstTrk["desc"]) ?? text(metadata["desc"]),
    segments,
    // Consideramos que trae elevación si al menos el 90 % de los puntos la tienen.
    hasElevation: withEle / all.length >= 0.9,
    waypoints: asArray(gpx["wpt"] as XmlNode | XmlNode[] | undefined).flatMap((w) => {
      const p = toPoint(w);
      return p ? [{ lat: p.lat, lon: p.lon, name: text(w["name"]), type: text(w["type"]) }] : [];
    }),
  };
}

/** Genera un GPX 1.1 mínimo a partir de una línea (para servir el track simplificado). */
export function buildGpx(name: string, points: readonly TrackPoint[], attribution: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pts = points
    .map(
      (p) =>
        `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${
          p.ele !== null ? `<ele>${p.ele.toFixed(1)}</ele>` : ""
        }</trkpt>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="asesor-rutas-senderismo" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${esc(name)}</name><copyright author="${esc(attribution)}"/></metadata>
  <trk>
    <name>${esc(name)}</name>
    <trkseg>
${pts}
    </trkseg>
  </trk>
</gpx>
`;
}
