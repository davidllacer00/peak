/**
 * Añade el perfil de subida a las rutas ya medidas, sin tocar sus demás cifras.
 * Altitudes: Copernicus DEM 90 m vía api.open-meteo.com. Guarda tras cada ruta y se puede repetir.
 * Uso: npx tsx scripts/anadir-perfiles.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { medir, muestrear, unirRecorrido, type RutaMedida } from "../lib/asesor";
import { vivoRoute } from "../lib/peak/vivo";

const ARCHIVO = "data/medidas-rutas.json";
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

async function altitudes(puntos: { lat: number; lon: number }[]): Promise<number[]> {
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${puntos.map((p) => p.lat.toFixed(5))}&longitude=${puntos.map((p) => p.lon.toFixed(5))}`;
  for (let intento = 0; ; intento++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (res.ok) return ((await res.json()) as { elevation: number[] }).elevation;
    if (res.status !== 429 || intento === 5) throw new Error(`altitudes: HTTP ${res.status}`);
    await espera(65000);
  }
}

async function main() {
  const rutas = JSON.parse(readFileSync(ARCHIVO, "utf8")) as RutaMedida[];
  for (const r of rutas) {
    if (r.perfil) continue;
    try {
      const detalle = await vivoRoute(r.id);
      const linea = detalle && unirRecorrido(detalle.track.map((t) => t.map(([lat, lon]) => ({ lat, lon }))));
      if (!linea) continue;
      const { perfil, km } = medir(linea, await altitudes(muestrear(linea)));
      // La distancia publicada manda: el perfil se ajusta a ella.
      r.perfil = perfil?.map(([d, h]) => [Math.round((d * r.km * 100) / km) / 100, h]);
      writeFileSync(ARCHIVO, JSON.stringify(rutas, null, 1));
      await espera(11000);
    } catch (e) {
      console.log(`${r.nombre}: ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`${rutas.filter((r) => r.perfil).length} de ${rutas.length} con perfil`);
}

void main();
