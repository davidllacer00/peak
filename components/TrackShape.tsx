import type { RouteDetail } from "@/lib/peak/types";

export function TrackShape({ track, animar = false }: { track: RouteDetail["track"]; animar?: boolean }) {
  const puntos = track.flat();
  if (puntos.length < 2) return null;
  let minLat = Infinity, minLon = Infinity, maxLat = -Infinity, maxLon = -Infinity;
  for (const [lat, lon] of puntos) {
    minLat = Math.min(minLat, lat);
    minLon = Math.min(minLon, lon);
    maxLat = Math.max(maxLat, lat);
    maxLon = Math.max(maxLon, lon);
  }
  const aspecto = Math.cos((minLat + maxLat) * Math.PI / 360);
  const escala = 88 / (Math.max(maxLat - minLat, (maxLon - minLon) * aspecto) || 1);
  const trazado = track.map((tramo) => tramo.map(([lat, lon], i) => {
    const x = 50 + (lon - (minLon + maxLon) / 2) * escala * aspecto;
    const y = 50 - (lat - (minLat + maxLat) / 2) * escala;
    return `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" "));

  return <svg viewBox="0 0 100 100" role="img" aria-label="Forma del recorrido" className="h-full w-full text-ink">
    <path d={trazado.join(" ")} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
      strokeLinejoin="round" pathLength="1" className={animar ? "track-draw" : undefined} />
  </svg>;
}
