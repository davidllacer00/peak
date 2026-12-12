import { z } from "zod";
import type { LatLon } from "./geo";

/**
 * Cliente mínimo de Open-Meteo (https://open-meteo.com). Gratuito solo para uso
 * NO comercial; datos bajo CC BY 4.0 (atribución "Weather data by Open-Meteo.com").
 */

export const OPEN_METEO_ATTRIBUTION = "Datos meteorológicos y de elevación: Open-Meteo.com (CC BY 4.0)";

const baseUrl = () => (process.env.OPEN_METEO_BASE_URL ?? "https://api.open-meteo.com").replace(/\/$/, "");

export const HOURLY_VARS = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation",
  "precipitation_probability",
  "wind_speed_10m",
  "wind_gusts_10m",
  "wind_direction_10m",
  "uv_index",
  "cloud_cover",
  "weather_code",
] as const;

export const DAILY_VARS = [
  "sunrise",
  "sunset",
  "daylight_duration",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "precipitation_probability_max",
  "wind_gusts_10m_max",
  "uv_index_max",
] as const;

const numArr = z.array(z.number().nullable());

/** Datos horarios y diarios de UN día, tal como los guardamos en clima_cache.payload. */
export const DayForecastSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().nullable().optional(),
  timezone: z.string(),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: numArr,
    apparent_temperature: numArr,
    precipitation: numArr,
    precipitation_probability: numArr,
    wind_speed_10m: numArr,
    wind_gusts_10m: numArr,
    wind_direction_10m: numArr,
    uv_index: numArr,
    cloud_cover: numArr,
    weather_code: numArr,
  }),
  daily: z.object({
    time: z.array(z.string()),
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
    daylight_duration: numArr,
    temperature_2m_max: numArr,
    temperature_2m_min: numArr,
    precipitation_sum: numArr,
    precipitation_probability_max: numArr,
    wind_gusts_10m_max: numArr,
    uv_index_max: numArr,
  }),
});
export type DayForecast = z.infer<typeof DayForecastSchema>;

export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

/** Previsión de un día concreto (zona horaria Europe/Madrid, viento en km/h). */
export async function fetchDayForecast(point: LatLon, fecha: string, signal?: AbortSignal): Promise<DayForecast> {
  const params = new URLSearchParams({
    latitude: point.lat.toFixed(4),
    longitude: point.lon.toFixed(4),
    hourly: HOURLY_VARS.join(","),
    daily: DAILY_VARS.join(","),
    timezone: "Europe/Madrid",
    wind_speed_unit: "kmh",
    start_date: fecha,
    end_date: fecha,
  });
  const res = await fetch(`${baseUrl()}/v1/forecast?${params}`, { signal, cache: "no-store" });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const reason =
      body && typeof body === "object" && "reason" in body ? String((body as { reason: unknown }).reason) : res.statusText;
    throw new UpstreamError(`Open-Meteo respondió ${res.status}: ${reason}`, res.status);
  }
  const parsed = DayForecastSchema.safeParse(body);
  if (!parsed.success) throw new UpstreamError("Respuesta de Open-Meteo con formato inesperado", 502);
  return parsed.data;
}

/**
 * Elevaciones (m) desde el MDT Copernicus GLO-90 vía Open-Meteo. Máximo 100
 * coordenadas por petición: troceamos y respetamos un pequeño intervalo entre llamadas.
 */
export async function fetchElevations(points: readonly LatLon[], delayMs = 250): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 100) {
    const chunk = points.slice(i, i + 100);
    const params = new URLSearchParams({
      latitude: chunk.map((p) => p.lat.toFixed(5)).join(","),
      longitude: chunk.map((p) => p.lon.toFixed(5)).join(","),
    });
    let attempt = 0;
    for (;;) {
      const res = await fetch(`${baseUrl()}/v1/elevation?${params}`);
      if (res.ok) {
        const body = z.object({ elevation: z.array(z.number()) }).parse(await res.json());
        out.push(...body.elevation);
        break;
      }
      if (res.status === 429 && attempt < 4) {
        attempt++;
        await new Promise((r) => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw new UpstreamError(`Open-Meteo elevation respondió ${res.status}`, res.status);
    }
    if (i + 100 < points.length) await new Promise((r) => setTimeout(r, delayMs));
  }
  return out;
}
