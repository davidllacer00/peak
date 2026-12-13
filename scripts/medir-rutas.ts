/**
 * Mide una sola vez las rutas de un día (distancia, subida, duración) y lo guarda en
 * data/medidas-rutas.json, para que el asesor no tenga que pedir altitudes en cada consulta.
 * Altitudes: EU-DEM 25 m (Copernicus) vía api.opentopodata.org, máximo 1 petición por segundo.
 * Uso: npx tsx scripts/medir-rutas.ts            (mide todas de nuevo)
 *      npx tsx scripts/medir-rutas.ts --faltan   (añade solo las que no están, sin tocar las demás)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { medir, muestrear, unirRecorrido } from "../lib/asesor";
import { isCircular, totalDistance } from "../lib/geo";
import { vivoRoute, vivoRoutes } from "../lib/peak/vivo";

async function altitudes(puntos: { lat: number; lon: number }[]): Promise<number[]> {
  const res = await fetch("https://api.opentopodata.org/v1/eudem25m", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ locations: puntos.map((p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`).join("|") }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`altitudes: HTTP ${res.status}`);
  const { results } = (await res.json()) as { results: { elevation: number | null }[] };
  if (results.length !== puntos.length) throw new Error("Faltan muestras de altitud");
  return results.map(({ elevation }) => {
    if (elevation === null || !Number.isFinite(elevation)) throw new Error("Falta altitud en el recorrido");
    return elevation;
  });
}

async function main() {
  const previas = JSON.parse(readFileSync("data/medidas-rutas.json", "utf8")) as { id: string }[];
  const soloFaltan = process.argv.includes("--faltan");
  const rutas = (await vivoRoutes()).filter((r) => !r.multiDay && !(soloFaltan && previas.some((p) => p.id === r.id)));
  const salida: unknown[] = soloFaltan ? [...previas] : [];
  const fuera: string[] = [];
  for (const r of rutas) {
    try {
      const detalle = await vivoRoute(r.id);
      const linea = detalle && unirRecorrido(detalle.track.map((t) => t.map(([lat, lon]) => ({ lat, lon }))));
      if (!linea) { fuera.push(`${r.province}: ${r.name} (recorrido con huecos)`); continue; }
      await new Promise((ok) => setTimeout(ok, 1100));
      const circular = isCircular(linea, totalDistance(linea));
      const muestras = muestrear(linea, circular ? 100 : 50);
      salida.push({ id: r.id, nombre: r.name, zona: r.province, ...medir(linea, await altitudes(muestras)) });
    } catch (e) {
      fuera.push(`${r.province}: ${r.name} (${e instanceof Error ? e.message : e})`);
    }
  }
  // Si un servicio falla a medias, no se pisan los datos buenos.
  if (salida.length < previas.length * 0.95) throw new Error(`Solo ${salida.length} de ${previas.length}: no se guarda. ${fuera.slice(0, 3).join("; ")}`);
  writeFileSync("data/medidas-rutas.json", JSON.stringify(salida, null, 1));
  console.log(`${salida.length} medidas, ${fuera.length} fuera`);
  console.log(fuera.join("\n"));
}

void main();
