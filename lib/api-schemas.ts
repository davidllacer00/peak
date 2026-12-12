import { z } from "zod";
import { DIFICULTADES, ESTACIONES, PROVINCIAS, TERRENOS, TIPOS_CONSEJO } from "./route-meta";

/** Esquemas Zod de los query params de la API (todo llega como string). */

const optNum = (min: number, max: number) => z.coerce.number().min(min).max(max).optional();

const optBool = z
  .enum(["true", "false", "1", "0", "si", "sí", "no"])
  .transform((v) => ["true", "1", "si", "sí"].includes(v))
  .optional();

const csvEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(z.enum(values)).min(1))
    .optional();

const fechaIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "formato YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), "fecha inexistente");

const hora = z
  .string()
  .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "formato HH:MM (24 h)")
  .transform((s) => s.padStart(5, "0"));

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug con minúsculas, números y guiones");

/** Referencia a una ruta: ruta_id (uuid) o slug. Acepta también id= en /api/route. */
const rutaRef = {
  ruta_id: z.string().uuid("ruta_id debe ser un UUID").optional(),
  id: z.string().uuid("id debe ser un UUID").optional(),
  slug: slug.optional(),
};

export const WeatherQuerySchema = z
  .object({
    lat: optNum(-90, 90),
    lon: optNum(-180, 180),
    ...rutaRef,
    fecha: fechaIso.optional(),
    hora_inicio: hora.optional(),
    duracion_h: z.coerce.number().min(0.5).max(14).optional(),
  })
  .refine((q) => (q.lat !== undefined && q.lon !== undefined) || q.ruta_id || q.id || q.slug, {
    message: "Indica lat y lon, o una ruta con ruta_id o slug",
  });
export type WeatherQuery = z.infer<typeof WeatherQuerySchema>;

export const RouteQuerySchema = z
  .object({
    ...rutaRef,
    incluir: z
      .string()
      .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean))
      .pipe(z.array(z.enum(["perfil", "track"])))
      .optional(),
  })
  .refine((q) => q.id || q.ruta_id || q.slug, { message: "Indica id (uuid) o slug" });

export const ORDENES = ["nombre", "distancia", "desnivel", "dificultad", "duracion", "cercania", "valoracion"] as const;

export const RoutesQuerySchema = z
  .object({
    km_min: optNum(0, 200),
    km_max: optNum(0, 200),
    desnivel_min: optNum(0, 5000),
    desnivel_max: optNum(0, 5000),
    dificultad: csvEnum(DIFICULTADES),
    provincia: z.enum(PROVINCIAS).optional(),
    circular: optBool,
    apta_perros: optBool,
    apta_ninos: optBool,
    tipo_terreno: csvEnum(TERRENOS),
    evitar_terreno: csvEnum(TERRENOS),
    mes: z.coerce.number().int().min(1).max(12).optional(),
    q: z.string().trim().min(2).max(80).optional(),
    cerca_de: z
      .string()
      .regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/, "formato lat,lon")
      .transform((s) => s.split(",").map(Number) as [number, number])
      .optional(),
    lat: optNum(-90, 90),
    lon: optNum(-180, 180),
    radio_km: optNum(1, 500),
    orden: z.enum(ORDENES).optional(),
    dir: z.enum(["asc", "desc"]).optional(),
    pagina: z.coerce.number().int().min(1).default(1),
    por_pagina: z.coerce.number().int().min(1).max(50).default(20),
  })
  .refine((q) => q.km_min === undefined || q.km_max === undefined || q.km_min <= q.km_max, {
    message: "km_min no puede ser mayor que km_max",
  })
  .refine((q) => q.desnivel_min === undefined || q.desnivel_max === undefined || q.desnivel_min <= q.desnivel_max, {
    message: "desnivel_min no puede ser mayor que desnivel_max",
  })
  .refine((q) => q.radio_km === undefined || q.cerca_de !== undefined || (q.lat !== undefined && q.lon !== undefined), {
    message: "radio_km necesita cerca_de=lat,lon (o lat y lon)",
  });
export type RoutesQuery = z.infer<typeof RoutesQuerySchema>;

export const TipsQuerySchema = z
  .object({
    ...rutaRef,
    tipo: z.enum(TIPOS_CONSEJO).optional(),
    temporada: z.enum(ESTACIONES).optional(),
    fecha: fechaIso.optional(),
  })
  .refine((q) => q.ruta_id || q.id || q.slug, { message: "Indica ruta_id (uuid) o slug" });

/** Estación (hemisferio norte, meteorológica) a partir de una fecha YYYY-MM-DD. */
export function estacionDe(fecha: string): (typeof ESTACIONES)[number] {
  const m = Number(fecha.slice(5, 7));
  return m >= 3 && m <= 5 ? "primavera" : m >= 6 && m <= 8 ? "verano" : m >= 9 && m <= 11 ? "otono" : "invierno";
}
