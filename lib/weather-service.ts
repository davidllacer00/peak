import "server-only";
import type { LatLon } from "./geo";
import { ApiError } from "./http";
import { DayForecastSchema, UpstreamError, fetchDayForecast, type DayForecast } from "./open-meteo";
import { serviceClient } from "./supabase";

/** TTL de la caché de clima (1 h): la previsión de Open-Meteo se actualiza cada hora. */
export const CLIMA_TTL_SECONDS = 3600;
export const MAX_DIAS_PREVISION = 16;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Fecha de hoy en Europa/Madrid como YYYY-MM-DD. */
export function hoyMadrid(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(fecha: string, days: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Valida que la fecha esté dentro del horizonte de previsión (hoy … hoy+15). */
export function checkFecha(fecha: string, hoy = hoyMadrid()): void {
  const max = addDays(hoy, MAX_DIAS_PREVISION - 1);
  if (fecha < hoy) {
    throw new ApiError("fuera_de_rango", `La fecha ${fecha} ya ha pasado. La previsión va de hoy (${hoy}) a ${max}.`, {
      fecha_min: hoy,
      fecha_max: max,
    });
  }
  if (fecha > max) {
    throw new ApiError(
      "fuera_de_rango",
      `Solo hay previsión fiable a ${MAX_DIAS_PREVISION} días vista (hasta ${max}). Para ${fecha} vuelve a preguntar más cerca de la fecha.`,
      { fecha_min: hoy, fecha_max: max },
    );
  }
}

export interface ForecastResult {
  forecast: DayForecast;
  cache: { hit: boolean; fetched_at: string; clave: { lat_r: number; lon_r: number } };
}

/**
 * Previsión de un día con caché en Supabase (clima_cache). Si no hay service role
 * configurada, funciona sin caché. Un fallo de la caché nunca rompe la respuesta.
 */
export async function getForecast(point: LatLon, fecha: string): Promise<ForecastResult> {
  const lat_r = round2(point.lat);
  const lon_r = round2(point.lon);
  const sb = serviceClient();

  if (sb) {
    const { data, error } = await sb
      .from("clima_cache")
      .select("payload,fetched_at")
      .eq("lat_r", lat_r)
      .eq("lon_r", lon_r)
      .eq("fecha", fecha)
      .eq("fuente", "open-meteo")
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error) console.warn("[clima_cache] lectura:", error.message);
    const cached = data ? DayForecastSchema.safeParse((data as { payload: unknown }).payload) : null;
    if (cached?.success) {
      return { forecast: cached.data, cache: { hit: true, fetched_at: (data as { fetched_at: string }).fetched_at, clave: { lat_r, lon_r } } };
    }
  }

  let forecast: DayForecast;
  try {
    // Pedimos en la coordenada redondeada para que la caché sea coherente.
    forecast = await fetchDayForecast({ lat: lat_r, lon: lon_r }, fecha, AbortSignal.timeout(8000));
  } catch (e) {
    if (e instanceof UpstreamError && e.status === 400) {
      throw new ApiError("fuera_de_rango", `Open-Meteo no tiene previsión para esa fecha o lugar: ${e.message}`);
    }
    throw new ApiError("servicio_externo", "No se ha podido consultar Open-Meteo ahora mismo. Prueba en unos minutos.");
  }

  const fetched_at = new Date().toISOString();
  if (sb) {
    const { error } = await sb.from("clima_cache").upsert(
      {
        lat_r,
        lon_r,
        fecha,
        fuente: "open-meteo",
        payload: forecast,
        fetched_at,
        ttl_seconds: CLIMA_TTL_SECONDS,
        expires_at: new Date(Date.now() + CLIMA_TTL_SECONDS * 1000).toISOString(),
      },
      { onConflict: "lat_r,lon_r,fecha,fuente" },
    );
    if (error) console.warn("[clima_cache] escritura:", error.message);
  }
  return { forecast, cache: { hit: false, fetched_at, clave: { lat_r, lon_r } } };
}
