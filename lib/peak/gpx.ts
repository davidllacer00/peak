import type { RouteDetail } from "./types";

export function generarGpx(ruta: Pick<RouteDetail, "name" | "track">): string {
  const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
  const nombre = ruta.name.replace(/[&<>"']/g, (letra) => escapes[letra]!);
  const tramos = ruta.track.map((tramo) =>
    `<trkseg>${tramo.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"></trkpt>`).join("")}</trkseg>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="PEAK" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>${nombre}</name>${tramos}</trk>
</gpx>`;
}
