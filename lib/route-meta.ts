import { z } from "zod";

/**
 * Esquema de /data/meta/<slug>.json: los campos que NO salen del GPX y que el equipo
 * revisa a mano. Todo es opcional/nullable: lo que no se sabe se deja en null
 * (nunca se inventa). La ingesta calcula `campos_pendientes` a partir de los null.
 */

export const DIFICULTADES = ["facil", "moderada", "dificil", "muy_dificil"] as const;
export const TERRENOS = [
  "pista", "sendero", "senda_estrecha", "pedregoso", "roca", "trepada",
  "barro", "asfalto", "arena", "escaleras", "via_ferrata",
] as const;
export const RIESGOS = [
  "caidas", "calor", "viento", "crecida", "niebla", "desorientacion", "desprendimientos",
  "vertigo", "hielo_nieve", "tormenta", "incendio", "fauna", "caza", "trafico", "sin_agua", "sin_cobertura",
] as const;
export const TIPOS_CONSEJO = [
  "calzado", "agua", "clima", "peligro", "aparcamiento", "epoca", "fauna", "orientacion", "transporte", "otros",
] as const;
export const ESTACIONES = ["primavera", "verano", "otono", "invierno", "todo_el_ano"] as const;
export const TIPOS_POI = [
  "fuente", "mirador", "refugio", "peligro", "cruce", "aparcamiento", "bar", "cima", "parada_bus", "otro",
] as const;
export const PROVINCIAS = ["Alicante", "Castellón", "Valencia"] as const;

const mes = z.number().int().min(1).max(12);

export const ConsejoMetaSchema = z.object({
  texto: z.string().min(10).max(1000),
  tipo: z.enum(TIPOS_CONSEJO),
  temporadas: z.array(z.enum(ESTACIONES)).default(["todo_el_ano"]),
  /** Hecho de la ruta en el que se basa (p. ej. "6,2 km sin fuentes; 780 m de desnivel"). */
  basado_en: z.string().min(3),
  origen: z.enum(["equipo", "fuente_enlazada"]).default("equipo"),
  url_fuente: z.string().url().nullable().default(null),
});

export const PoiMetaSchema = z.object({
  tipo: z.enum(TIPOS_POI),
  nombre: z.string().nullable().default(null),
  lat: z.number(),
  lon: z.number(),
  notas: z.string().nullable().default(null),
  fuente: z.enum(["osm", "gpx", "equipo"]),
  osm_id: z.string().nullable().default(null),
});

export const RouteMetaSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  nombre: z.string().min(3),
  descripcion: z.string().nullable().default(null),
  codigo_oficial: z.string().nullable().default(null),
  osm_relation_id: z.number().int().positive().nullable().default(null),
  provincia: z.enum(PROVINCIAS).nullable().default(null),
  comarca: z.string().nullable().default(null),
  municipio_inicio: z.string().nullable().default(null),
  espacio_natural: z.string().nullable().default(null),

  // Criterio (manual)
  dificultad: z.enum(DIFICULTADES).nullable().default(null),
  dificultad_tecnica: z.number().int().min(1).max(5).nullable().default(null),
  esfuerzo_fisico: z.number().int().min(1).max(5).nullable().default(null),
  tipo_terreno: z.array(z.enum(TERRENOS)).default([]),
  superficie_dominante: z.enum(TERRENOS).nullable().default(null),
  exposicion_sol: z.enum(["baja", "media", "alta"]).nullable().default(null),
  sombra_pct: z.number().int().min(0).max(100).nullable().default(null),
  agua_disponible: z.boolean().nullable().default(null),
  agua_notas: z.string().nullable().default(null),
  cobertura_movil: z.enum(["buena", "parcial", "nula"]).nullable().default(null),
  mejor_epoca: z.array(mes).default([]),
  meses_a_evitar: z.array(mes).default([]),
  riesgos: z.array(z.enum(RIESGOS)).default([]),
  apta_perros: z.boolean().nullable().default(null),
  apta_ninos: z.boolean().nullable().default(null),
  orientacion_predominante: z.enum(["N", "NE", "E", "SE", "S", "SO", "O", "NO", "variada"]).nullable().default(null),
  aparcamiento_desc: z.string().nullable().default(null),
  aparcamiento_coste_eur: z.number().min(0).nullable().default(null),
  aparcamiento_plazas_aprox: z.number().int().min(0).nullable().default(null),
  transporte_publico: z.string().nullable().default(null),

  // Procedencia
  fuente: z.string().min(2),
  fuente_url: z.string().url().nullable().default(null),
  licencia: z.string().min(2),
  atribucion: z.string().min(2),

  /** true solo cuando una persona del equipo ha revisado TODOS los campos de criterio. */
  verificada: z.boolean().default(false),
  consejos: z.array(ConsejoMetaSchema).default([]),
  puntos_interes: z.array(PoiMetaSchema).default([]),
  /** Notas internas del equipo; no se cargan en BD. */
  _notas_equipo: z.string().optional(),
});
export type RouteMeta = z.infer<typeof RouteMetaSchema>;

/** Campos de criterio que debe revisar el equipo; si están vacíos van a `campos_pendientes`. */
export const CAMPOS_REVISABLES = [
  "provincia", "comarca", "municipio_inicio", "dificultad", "dificultad_tecnica", "esfuerzo_fisico",
  "tipo_terreno", "exposicion_sol", "agua_disponible", "cobertura_movil", "mejor_epoca", "riesgos",
  "apta_perros", "apta_ninos", "aparcamiento_desc", "transporte_publico", "consejos",
] as const satisfies readonly (keyof RouteMeta)[];

export function camposPendientes(meta: RouteMeta): string[] {
  return CAMPOS_REVISABLES.filter((k) => {
    const v = meta[k];
    return v === null || v === undefined || (Array.isArray(v) && v.length === 0);
  });
}

/** Entrada de /data/catalogo-rutas.json: qué rutas OSM queremos cargar. */
export const CatalogEntrySchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  osm_relation_id: z.number().int().positive(),
  zona: z.string(),
  /** Nombre esperado (para comprobar que el id OSM es la ruta que creemos). */
  nombre_esperado: z.string().optional(),
});
export const CatalogSchema = z.array(CatalogEntrySchema);
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
