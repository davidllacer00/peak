import "server-only";
import { z } from "zod";
import { ApiError } from "./http";
import { DIFICULTADES, ESTACIONES, RIESGOS, TERRENOS, TIPOS_CONSEJO, TIPOS_POI } from "./route-meta";
import { publicClient } from "./supabase";

/**
 * Acceso a datos del catálogo (clave anon → respeta RLS) y mapeo a la forma
 * compacta y agrupada que devuelve la API. Las filas se validan con Zod.
 */

const num = z.coerce.number();
const numN = z.coerce.number().nullable();
const strN = z.string().nullable();
const boolN = z.boolean().nullable();

export const ResumenRowSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  nombre: z.string(),
  codigo_oficial: strN,
  provincia: strN,
  comarca: strN,
  municipio_inicio: strN,
  espacio_natural: strN,
  inicio_lat: numN,
  inicio_lon: numN,
  distancia_km: numN,
  desnivel_pos_m: numN,
  desnivel_neg_m: numN,
  altitud_max_m: numN,
  duracion_estimada_min: numN,
  dificultad: z.enum(DIFICULTADES).nullable(),
  circular: boolN,
  tipo_terreno: z.array(z.enum(TERRENOS)),
  exposicion_sol: strN,
  agua_disponible: boolN,
  apta_perros: boolN,
  apta_ninos: boolN,
  mejor_epoca: z.array(num),
  riesgos: z.array(z.enum(RIESGOS)),
  verificada: z.boolean(),
  n_ejecuciones: num,
  valoracion_media: numN,
  n_consejos: num,
  atribucion: z.string(),
  distancia_origen_km: numN.optional(),
  total_resultados: num.optional(),
});
export type ResumenRow = z.infer<typeof ResumenRowSchema>;

export const FichaRowSchema = ResumenRowSchema.omit({
  distancia_origen_km: true,
  total_resultados: true,
  n_consejos: true,
}).extend({
  descripcion: strN,
  osm_relation_id: numN,
  fin_lat: numN,
  fin_lon: numN,
  altitud_min_m: numN,
  pendiente_media_pct: numN,
  pendiente_max_pct: numN,
  duracion_metodo: z.string(),
  elevacion_fuente: strN,
  dificultad_tecnica: numN,
  esfuerzo_fisico: numN,
  superficie_dominante: strN,
  sombra_pct: numN,
  agua_notas: strN,
  cobertura_movil: strN,
  meses_a_evitar: z.array(num),
  orientacion_predominante: strN,
  aparcamiento_desc: strN,
  aparcamiento_coste_eur: numN,
  aparcamiento_plazas_aprox: numN,
  transporte_publico: strN,
  gpx_url: strN,
  fuente: z.string(),
  fuente_url: strN,
  licencia: z.string(),
  campos_pendientes: z.array(z.string()),
  updated_at: z.string(),
  tiempo_real_medio_min: numN,
  track_geojson: z.unknown().nullable(),
});
export type FichaRow = z.infer<typeof FichaRowSchema>;

export const PoiRowSchema = z.object({
  id: z.string().uuid(),
  ruta_id: z.string().uuid(),
  tipo: z.enum(TIPOS_POI),
  nombre: strN,
  notas: strN,
  lat: num,
  lon: num,
  distancia_desde_inicio_km: numN,
  distancia_al_track_m: numN,
  elevacion_m: numN,
  fuente: z.string(),
  osm_id: strN,
  verificado: z.boolean(),
});

export const ConsejoRowSchema = z.object({
  id: z.string().uuid(),
  ruta_id: z.string().uuid(),
  autor_nombre: z.string(),
  texto: z.string(),
  tipo: z.enum(TIPOS_CONSEJO),
  temporadas: z.array(z.enum(ESTACIONES)),
  basado_en: strN,
  votos_utiles: num,
  origen: z.string(),
  url_fuente: strN,
  created_at: z.string(),
});
export type ConsejoRow = z.infer<typeof ConsejoRowSchema>;

export const PerfilRowSchema = z.object({
  orden: num,
  lat: num,
  lon: num,
  elevacion_m: num,
  distancia_acumulada_km: num,
  pendiente_pct: numN,
});

function parseRows<S extends z.ZodType>(schema: S, rows: unknown, what: string): z.infer<S>[] {
  const parsed = z.array(schema).safeParse(rows);
  if (!parsed.success) {
    console.error(`[db] ${what} con formato inesperado`, parsed.error.issues.slice(0, 3));
    throw new ApiError("interno", `Los datos de ${what} no tienen el formato esperado.`);
  }
  return parsed.data;
}

function dbError(what: string, error: { message: string; code?: string }): never {
  console.error(`[db] ${what}:`, error);
  throw new ApiError("servicio_externo", `No se pudo consultar ${what} en la base de datos.`);
}

// ---------------------------------------------------------------------------

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Busca una ruta por id (uuid) o slug. */
export async function getFicha(ref: { id?: string; slug?: string }, withTrack: boolean): Promise<FichaRow> {
  const cols = withTrack ? "*" : Object.keys(FichaRowSchema.shape).filter((k) => k !== "track_geojson").join(",");
  let q = publicClient().from("v_rutas_ficha").select(cols);
  if (ref.id) {
    if (!UUID_RE.test(ref.id)) throw new ApiError("parametros_invalidos", "El id debe ser un UUID; para nombres usa ?slug=");
    q = q.eq("id", ref.id);
  } else if (ref.slug) {
    q = q.eq("slug", ref.slug);
  }
  const { data, error } = await q.limit(1);
  if (error) dbError("la ruta", error);
  const rows = parseRows(FichaRowSchema.extend({ track_geojson: z.unknown().optional() }), data, "la ruta");
  const row = rows[0];
  if (!row) throw new ApiError("no_encontrado", `No hay ninguna ruta publicada con ${ref.id ? `id ${ref.id}` : `slug "${ref.slug}"`}.`);
  return { ...row, track_geojson: row.track_geojson ?? null };
}

export async function getPois(rutaId: string) {
  const { data, error } = await publicClient()
    .from("v_puntos_interes")
    .select("*")
    .eq("ruta_id", rutaId)
    .order("distancia_desde_inicio_km", { ascending: true, nullsFirst: false });
  if (error) dbError("los puntos de interés", error);
  return parseRows(PoiRowSchema, data, "los puntos de interés");
}

export async function getConsejos(rutaId: string, filtros: { tipo?: string; temporada?: string } = {}): Promise<ConsejoRow[]> {
  let q = publicClient()
    .from("consejos")
    .select("id,ruta_id,autor_nombre,texto,tipo,temporadas,basado_en,votos_utiles,origen,url_fuente,created_at")
    .eq("ruta_id", rutaId)
    .eq("estado_moderacion", "aprobado");
  if (filtros.tipo) q = q.eq("tipo", filtros.tipo);
  if (filtros.temporada) q = q.overlaps("temporadas", [filtros.temporada, "todo_el_ano"]);
  const { data, error } = await q.order("votos_utiles", { ascending: false }).order("created_at", { ascending: true });
  if (error) dbError("los consejos", error);
  return parseRows(ConsejoRowSchema, data, "los consejos");
}

export async function getPerfil(rutaId: string) {
  const { data, error } = await publicClient()
    .from("ruta_puntos")
    .select("orden,lat,lon,elevacion_m,distancia_acumulada_km,pendiente_pct")
    .eq("ruta_id", rutaId)
    .order("orden");
  if (error) dbError("el perfil", error);
  return parseRows(PerfilRowSchema, data, "el perfil");
}

export interface BuscarParams {
  p_km_min?: number;
  p_km_max?: number;
  p_desnivel_min?: number;
  p_desnivel_max?: number;
  p_dificultades?: string[];
  p_provincia?: string;
  p_circular?: boolean;
  p_apta_perros?: boolean;
  p_apta_ninos?: boolean;
  p_tipo_terreno?: string[];
  p_evitar_terreno?: string[];
  p_mes?: number;
  p_texto?: string;
  p_cerca_lat?: number;
  p_cerca_lon?: number;
  p_radio_km?: number;
  p_orden: string;
  p_descendente: boolean;
  p_limite: number;
  p_desplazamiento: number;
}

export async function buscarRutas(params: BuscarParams): Promise<{ total: number; rows: ResumenRow[] }> {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));
  const { data, error } = await publicClient().rpc("buscar_rutas", clean);
  if (error) dbError("el listado de rutas", error);
  const rows = parseRows(ResumenRowSchema, data, "el listado de rutas");
  return { total: rows[0]?.total_resultados ?? 0, rows };
}

// ---------------------------------------------------------------------------
// Presentación para el agente
// ---------------------------------------------------------------------------

const ETIQUETA_DIFICULTAD: Record<string, string> = {
  facil: "fácil",
  moderada: "moderada",
  dificil: "difícil",
  muy_dificil: "muy difícil",
};

export const fmtDuracion = (min: number | null) => {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = Math.round((min % 60) / 5) * 5;
  return m === 60 ? `${h + 1} h` : h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};

const es = (n: number | null, d = 1) => (n === null ? "?" : n.toLocaleString("es-ES", { maximumFractionDigits: d }));

/** Frase factual de una línea que resume la ruta (sin opinión). */
export function fraseResumen(r: {
  circular: boolean | null;
  distancia_km: number | null;
  desnivel_pos_m: number | null;
  altitud_max_m: number | null;
  duracion_estimada_min: number | null;
  dificultad: string | null;
  verificada: boolean;
  campos_pendientes?: string[];
}): string {
  const tipo = r.circular === null ? "Ruta" : r.circular ? "Circular" : "Lineal";
  const dif = r.dificultad ? ETIQUETA_DIFICULTAD[r.dificultad] : null;
  const sugerida = (r.campos_pendientes ?? []).some((c) => c.startsWith("dificultad"));
  return [
    `${tipo} de ${es(r.distancia_km)} km con ${es(r.desnivel_pos_m, 0)} m de subida`,
    r.altitud_max_m !== null ? ` (techo a ${es(r.altitud_max_m, 0)} m)` : "",
    r.duracion_estimada_min ? `; unas ${fmtDuracion(r.duracion_estimada_min)} en movimiento` : "",
    dif ? `. Dificultad ${dif}${sugerida ? " (calculada, sin revisar)" : ""}` : "",
    r.verificada ? "." : ". Datos de criterio aún sin verificar por el equipo.",
  ].join("");
}

export function toResumen(r: ResumenRow) {
  return {
    id: r.id,
    slug: r.slug,
    nombre: r.nombre,
    codigo_oficial: r.codigo_oficial,
    provincia: r.provincia,
    municipio_inicio: r.municipio_inicio,
    inicio: r.inicio_lat !== null && r.inicio_lon !== null ? { lat: r.inicio_lat, lon: r.inicio_lon } : null,
    distancia_km: r.distancia_km,
    desnivel_pos_m: r.desnivel_pos_m,
    altitud_max_m: r.altitud_max_m,
    duracion_estimada_min: r.duracion_estimada_min,
    dificultad: r.dificultad,
    circular: r.circular,
    tipo_terreno: r.tipo_terreno,
    agua_disponible: r.agua_disponible,
    apta_perros: r.apta_perros,
    apta_ninos: r.apta_ninos,
    riesgos: r.riesgos,
    valoracion_media: r.valoracion_media,
    n_ejecuciones: r.n_ejecuciones,
    n_consejos: r.n_consejos,
    verificada: r.verificada,
    ...(r.distancia_origen_km != null ? { distancia_desde_origen_km: r.distancia_origen_km } : {}),
    resumen: fraseResumen({ ...r }),
  };
}
