import { NextResponse } from "next/server";
import type { z } from "zod";

/**
 * Utilidades HTTP comunes: CORS abierto (lectura pública; ElevenLabs llamará desde
 * sus servidores), formato de error estable y parseo de query con Zod.
 */

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Session-Id, X-Canal",
  "Access-Control-Max-Age": "86400",
};

export type ErrorCode =
  | "parametros_invalidos"
  | "no_encontrado"
  | "fuera_de_rango"
  | "servicio_externo"
  | "configuracion"
  | "interno";

const STATUS: Record<ErrorCode, number> = {
  parametros_invalidos: 400,
  fuera_de_rango: 400,
  no_encontrado: 404,
  servicio_externo: 502,
  configuracion: 500,
  interno: 500,
};

export class ApiError extends Error {
  constructor(
    readonly codigo: ErrorCode,
    message: string,
    readonly detalles?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
  get status(): number {
    return STATUS[this.codigo];
  }
}

export function ok<T extends object>(body: T, init?: { cacheSeconds?: number; status?: number }): NextResponse {
  const headers: Record<string, string> = { ...CORS_HEADERS };
  if (init?.cacheSeconds) {
    headers["Cache-Control"] = `public, s-maxage=${init.cacheSeconds}, stale-while-revalidate=${init.cacheSeconds * 2}`;
  } else {
    headers["Cache-Control"] = "no-store";
  }
  return NextResponse.json({ ok: true, ...body }, { status: init?.status ?? 200, headers });
}

export function fail(err: unknown): NextResponse {
  const e =
    err instanceof ApiError
      ? err
      : new ApiError("interno", "Error interno inesperado. Inténtalo de nuevo en un momento.");
  if (!(err instanceof ApiError)) console.error("[api] error no controlado:", err);
  else if (e.status >= 500) console.error(`[api] ${e.codigo}: ${e.message}`);
  return NextResponse.json(
    { ok: false, error: { codigo: e.codigo, mensaje: e.message, ...(e.detalles !== undefined ? { detalles: e.detalles } : {}) } },
    { status: e.status, headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } },
  );
}

export function options(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/** Parsea los query params (los repetidos se unen con coma) contra un esquema Zod. */
export function parseQuery<S extends z.ZodType>(url: URL, schema: S): z.infer<S> {
  const raw: Record<string, string> = {};
  for (const key of new Set(url.searchParams.keys())) {
    raw[key] = url.searchParams.getAll(key).join(",");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      "parametros_invalidos",
      "Hay parámetros que no son válidos.",
      parsed.error.issues.map((i) => ({ parametro: i.path.join(".") || "(consulta)", problema: i.message })),
    );
  }
  return parsed.data;
}

export const META_FUENTES = {
  osm: "Rutas: © colaboradores de OpenStreetMap (ODbL 1.0)",
  openMeteo: "Tiempo y elevación: Open-Meteo.com (CC BY 4.0, uso no comercial)",
} as const;

export function meta(fuentes: string[]) {
  return { generado_en: new Date().toISOString(), fuentes };
}
