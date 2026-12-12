import { haversine } from "./geo";
import type { RouteMetrics } from "./route-metrics";
import type { RouteMeta } from "./route-meta";

/**
 * Reglas transparentes para pre-rellenar lo que se puede DEDUCIR de los datos.
 * Todo lo que sale de aquí se marca como pendiente de revisión (verificada=false).
 */

/**
 * "Km-esfuerzo" (regla habitual en montañismo: 100 m de subida ≈ 1 km llano).
 * Sirve para sugerir dificultad y esfuerzo físico cuando el equipo aún no los ha puesto.
 */
export function kmEsfuerzo(m: Pick<RouteMetrics, "distancia_km" | "desnivel_pos_m">): number {
  return m.distancia_km + m.desnivel_pos_m / 100;
}

export function sugerirDificultad(
  m: Pick<RouteMetrics, "distancia_km" | "desnivel_pos_m">,
  dificultadTecnica: number | null,
): RouteMeta["dificultad"] {
  const ke = kmEsfuerzo(m);
  const niveles = ["facil", "moderada", "dificil", "muy_dificil"] as const;
  let i = ke < 10 ? 0 : ke < 18 ? 1 : ke < 28 ? 2 : 3;
  if ((dificultadTecnica ?? 0) >= 4) i = Math.min(3, i + 1);
  return niveles[i] ?? null;
}

export function sugerirEsfuerzo(m: Pick<RouteMetrics, "distancia_km" | "desnivel_pos_m">): number {
  const ke = kmEsfuerzo(m);
  return ke < 8 ? 1 : ke < 14 ? 2 : ke < 20 ? 3 : ke < 28 ? 4 : 5;
}

export interface PoiConDistancia {
  tipo: string;
  nombre: string | null;
  distancia_desde_inicio_km: number;
}

type Consejo = RouteMeta["consejos"][number];

const fmtKm = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });
const fmtH = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round((min % 60) / 15) * 15;
  return m === 60 ? `${h + 1} h` : m ? `${h} h ${m} min` : `${h} h`;
};

/**
 * Genera 2–3 consejos en tono cercano, cada uno con el hecho que lo justifica (basado_en).
 * Solo usa datos medidos (GPX/MDT) o presentes en OSM; nada inventado.
 */
export function generarConsejos(m: RouteMetrics, pois: readonly PoiConDistancia[], max = 3): Consejo[] {
  const candidatos: { prioridad: number; c: Consejo }[] = [];
  const fuentes = pois.filter((p) => p.tipo === "fuente");
  const horas = m.duracion_estimada_min / 60;

  if (fuentes.length === 0 && m.duracion_estimada_min >= 150) {
    const litros = Math.max(1, Math.ceil(horas * 0.5 * 2) / 2);
    candidatos.push({
      prioridad: 90,
      c: {
        texto: `No cuentes con rellenar por el camino: en el mapa no aparece ni una fuente junto al recorrido. Para unas ${fmtH(m.duracion_estimada_min)} andando, sal con ${fmtKm(litros)} litros como poco (más si aprieta el calor).`,
        tipo: "agua",
        temporadas: ["todo_el_ano"],
        basado_en: `0 fuentes en OSM a <150 m del track; duración MIDE ${fmtH(m.duracion_estimada_min)}`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  } else if (fuentes.length > 0) {
    const f = [...fuentes].sort((a, b) => a.distancia_desde_inicio_km - b.distancia_desde_inicio_km)[0]!;
    candidatos.push({
      prioridad: 60,
      c: {
        texto: `Hay fuente${fuentes.length > 1 ? "s" : ""} en el recorrido (la primera${f.nombre ? `, ${f.nombre},` : ""} hacia el km ${fmtKm(f.distancia_desde_inicio_km)}), pero en verano alguna se queda seca: no salgas con la botella vacía confiando en ella.`,
        tipo: "agua",
        temporadas: ["verano"],
        basado_en: `${fuentes.length} fuente(s) marcadas en el mapa junto al track; primera en el km ${fmtKm(f.distancia_desde_inicio_km)}`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  }

  if (!m.circular) {
    const d = haversine(m.inicio, m.fin) / 1000;
    if (d >= 1) {
      candidatos.push({
        prioridad: 85,
        c: {
          texto: `Ojo, que no es circular: terminas a unos ${fmtKm(d)} km en línea recta de donde empiezas. Organiza la vuelta antes de salir (dos coches, taxi, bus o deshacer el camino), que al final del día nadie quiere improvisar.`,
          tipo: "transporte",
          temporadas: ["todo_el_ano"],
          basado_en: `Ruta lineal; inicio y fin separados ${fmtKm(d)} km`,
          origen: "equipo",
          url_fuente: null,
        },
      });
    }
  }

  if (m.desnivel_neg_m >= 600) {
    candidatos.push({
      prioridad: 70,
      c: {
        texto: `Guarda piernas para el final: son ${m.desnivel_neg_m} m de bajada acumulada y es bajando cuando se cargan las rodillas y llegan los resbalones. Si tienes bastones, este es su día.`,
        tipo: "calzado",
        temporadas: ["todo_el_ano"],
        basado_en: `Desnivel negativo acumulado ${m.desnivel_neg_m} m`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  }

  if (m.pendiente_max_pct >= 25) {
    // Busca el km del tramo más empinado en el perfil.
    let km = 0;
    let max = 0;
    for (const p of m.perfil) {
      if (p.pendiente_pct !== null && Math.abs(p.pendiente_pct) > max) {
        max = Math.abs(p.pendiente_pct);
        km = p.distancia_acumulada_km;
      }
    }
    candidatos.push({
      prioridad: 65,
      c: {
        texto: `Hay un tramo muy empinado (cerca del ${Math.round(m.pendiente_max_pct)} % hacia el km ${fmtKm(km)}). Tómatelo con calma y paso corto; si llueve o hay grava suelta, ahí es donde hay que ir con más cuidado.`,
        tipo: "peligro",
        temporadas: ["todo_el_ano"],
        basado_en: `Pendiente máxima ${m.pendiente_max_pct} % en 200 m`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  }

  const salto = m.altitud_max_m - m.altitud_min_m;
  if (m.altitud_max_m >= 1000 && salto >= 400) {
    const grados = Math.round((salto * 0.65) / 100);
    candidatos.push({
      prioridad: 75,
      c: {
        texto: `Arriba estás a ${m.altitud_max_m} m, ${salto} m por encima del punto más bajo: cuenta con unos ${grados} grados menos que abajo, más el viento. Aunque en el coche haga bueno, mete una capa de abrigo.`,
        tipo: "clima",
        temporadas: ["otono", "invierno", "primavera"],
        basado_en: `Altitud máx. ${m.altitud_max_m} m, mín. ${m.altitud_min_m} m; gradiente estándar 0,65 °C/100 m`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  }

  if (m.duracion_estimada_min >= 300) {
    candidatos.push({
      prioridad: 60,
      c: {
        texto: `Son unas ${fmtH(m.duracion_estimada_min)} en movimiento sin contar paradas. En los meses de días cortos, sal temprano: es fácil que se te eche la tarde encima en la bajada.`,
        tipo: "epoca",
        temporadas: ["otono", "invierno"],
        basado_en: `Duración MIDE ${fmtH(m.duracion_estimada_min)} (${m.distancia_km} km, +${m.desnivel_pos_m} m)`,
        origen: "equipo",
        url_fuente: null,
      },
    });
  }

  return candidatos
    .sort((a, b) => b.prioridad - a.prioridad)
    .slice(0, max)
    .map((x) => x.c);
}
