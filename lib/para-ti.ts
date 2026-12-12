/** Recomendaciones de "Para ti": reglas sencillas sobre las medidas reales y las preferencias. Sin IA. */
import { NIVELES, type Nivel } from "./niveles";

export interface RutaCatalogo {
  id: string; nombre: string; zona: string; km: number; desnivelM: number; duracionMin: number; circular: boolean;
}
export interface Gustos { nivel: "" | Nivel; zonas: string[]; tipos: string[]; }
export type Recomendacion = { ruta: RutaCatalogo; motivos: string[] };

export function recomendar(rutas: RutaCatalogo[], gustos: Gustos, cuantas = 4): { personal: boolean; lista: Recomendacion[] } {
  const personal = Boolean(gustos.nivel || gustos.zonas.length || gustos.tipos.includes("Circulares") || gustos.tipos.includes("Ida y vuelta"));
  const valoradas = rutas.map((ruta) => {
    const motivos: string[] = [];
    let puntos = 0;
    if (gustos.zonas.includes(ruta.zona)) { puntos += 3; motivos.push("Zona que te tira"); }
    if (gustos.nivel) {
      const n = NIVELES[gustos.nivel];
      if (ruta.km >= n.minKm && ruta.km <= n.maxKm && ruta.desnivelM <= n.maxDesnivel) { puntos += 4; motivos.push(`Encaja en tu ritmo ${gustos.nivel}`); }
      else puntos -= Math.max(0, n.minKm - ruta.km, ruta.km - n.maxKm) / 4 + Math.max(0, ruta.desnivelM - n.maxDesnivel) / 200;
    }
    if (ruta.circular && gustos.tipos.includes("Circulares")) { puntos += 1; motivos.push("Circular, como te gustan"); }
    if (!ruta.circular && gustos.tipos.includes("Ida y vuelta")) { puntos += 1; motivos.push("Ida y vuelta"); }
    return { ruta, motivos, puntos };
  });
  if (!personal) {
    // Sin preferencias: una ruta corta por zona, para enseñar variedad.
    const porZona = new Map<string, Recomendacion>();
    for (const { ruta } of valoradas) if (ruta.km <= 14 && !porZona.has(ruta.zona)) porZona.set(ruta.zona, { ruta, motivos: [ruta.circular ? "Circular" : "Ida y vuelta"] });
    return { personal, lista: [...porZona.values()].slice(0, cuantas) };
  }
  valoradas.sort((a, b) => b.puntos - a.puntos || a.ruta.km - b.ruta.km);
  return { personal, lista: valoradas.slice(0, cuantas).map(({ ruta, motivos }) => ({ ruta, motivos: motivos.length ? motivos : ["Lo más parecido a lo que pides"] })) };
}
