/** Recomendaciones de "Para ti": reglas sencillas sobre las medidas reales y las preferencias. Sin IA. */
import { NIVELES, type Nivel } from "./niveles";

export interface RutaCatalogo {
  id: string; nombre: string; zona: string; km: number; desnivelM: number; duracionMin: number; circular: boolean;
}
export interface Gustos { nivel: "" | Nivel; zonas: string[]; tipos: string[]; }
export type Recomendacion = { ruta: RutaCatalogo; motivos: string[] };

/** Ruta que casi cualquiera puede hacer en una mañana: la que se enseña sin saber nada de ti. */
export const asequible = (r: Pick<RutaCatalogo, "km" | "desnivelM">) => r.km >= 4 && r.km <= 14 && r.desnivelM <= 500;

function valorar(ruta: RutaCatalogo, gustos: Gustos) {
  const motivos: string[] = [];
  const peros: string[] = [];
  let puntos = 0;
  if (gustos.zonas.includes(ruta.zona)) { puntos += 3; motivos.push("Zona que te tira"); }
  // Distancia que se busca cuando dos rutas empatan.
  let ideal = 10;
  if (gustos.nivel) {
    const n = NIVELES[gustos.nivel];
    ideal = (n.minKm + n.maxKm) / 2;
    if (ruta.km >= n.minKm && ruta.km <= n.maxKm && ruta.desnivelM <= n.maxDesnivel) { puntos += 4; motivos.push(`Encaja en tu ritmo ${gustos.nivel}`); }
    else {
      puntos -= Math.max(0, n.minKm - ruta.km, ruta.km - n.maxKm) / 4 + Math.max(0, ruta.desnivelM - n.maxDesnivel) / 200;
      if (ruta.km > n.maxKm) peros.push("Más larga de lo que sueles");
      if (ruta.km < n.minKm) peros.push("Más corta de lo que sueles");
      if (ruta.desnivelM > n.maxDesnivel) peros.push("Sube más de lo que sueles");
    }
  }
  if (ruta.circular && gustos.tipos.includes("Circulares")) { puntos += 1; motivos.push("Circular, como te gustan"); }
  if (!ruta.circular && gustos.tipos.includes("Ida y vuelta")) { puntos += 1; motivos.push("Ida y vuelta, como te gustan"); }
  const todos = [...motivos, ...peros];
  return { ruta, motivos: todos.length ? todos : ["De otra sierra, por variar"], puntos, lejos: Math.abs(ruta.km - ideal) };
}

/** Filtros de la portada; "" = sin filtrar. */
export interface Filtros { ritmo: "" | Nivel; distancia: "" | "corta" | "media" | "larga"; desnivel: "" | "poco" | "medio" | "mucho"; tipo: "" | "circular" | "ida"; }
export const SIN_FILTROS: Filtros = { ritmo: "", distancia: "", desnivel: "", tipo: "" };

export function filtrar(rutas: RutaCatalogo[], f: Filtros): RutaCatalogo[] {
  const n = f.ritmo ? NIVELES[f.ritmo] : null;
  return rutas.filter((r) =>
    (!n || (r.km >= n.minKm && r.km <= n.maxKm && r.desnivelM <= n.maxDesnivel))
    && (!f.distancia || (f.distancia === "corta" ? r.km <= 8 : f.distancia === "media" ? r.km > 8 && r.km <= 15 : r.km > 15))
    && (!f.desnivel || (f.desnivel === "poco" ? r.desnivelM <= 300 : f.desnivel === "medio" ? r.desnivelM > 300 && r.desnivelM <= 800 : r.desnivelM > 800))
    && (!f.tipo || r.circular === (f.tipo === "circular")));
}

/** `filtradas`: la persona ya ha acotado, así que sin preferencias no se descarta nada más por dura o larga. */
export function recomendar(rutas: RutaCatalogo[], gustos: Gustos, cuantas = 4, filtradas = false): { personal: boolean; lista: Recomendacion[] } {
  const personal = Boolean(gustos.nivel || gustos.zonas.length || gustos.tipos.includes("Circulares") || gustos.tipos.includes("Ida y vuelta"));
  if (!personal) {
    // Sin preferencias: una ruta asequible por sierra, para enseñar variedad.
    const porZona = new Map<string, Recomendacion>();
    for (const ruta of rutas) if ((filtradas || asequible(ruta)) && !porZona.has(ruta.zona)) porZona.set(ruta.zona, { ruta, motivos: [ruta.circular ? "Circular" : "Ida y vuelta"] });
    return { personal, lista: [...porZona.values()].slice(0, cuantas) };
  }
  const valoradas = rutas.map((ruta) => valorar(ruta, gustos)).sort((a, b) => b.puntos - a.puntos || a.lejos - b.lejos);
  // Como mucho dos por sierra, salvo en las que has elegido.
  const vistas = new Map<string, number>();
  const nombres = new Set<string>();
  const lista: Recomendacion[] = [];
  for (const { ruta, motivos } of valoradas) {
    if (lista.length === cuantas) break;
    const deZona = vistas.get(ruta.zona) ?? 0;
    if (nombres.has(ruta.nombre) || (deZona >= 2 && !gustos.zonas.includes(ruta.zona))) continue;
    nombres.add(ruta.nombre);
    vistas.set(ruta.zona, deZona + 1);
    lista.push({ ruta, motivos });
  }
  return { personal, lista };
}
