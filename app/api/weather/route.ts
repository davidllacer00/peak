import type { NextRequest } from "next/server";
import { WeatherQuerySchema } from "@/lib/api-schemas";
import { registrarConsulta } from "@/lib/consultas";
import { ApiError, META_FUENTES, fail, meta, ok, options, parseQuery } from "@/lib/http";
import { getFicha } from "@/lib/rutas";
import { summarizeWeather } from "@/lib/weather-summary";
import { checkFecha, getForecast, hoyMadrid } from "@/lib/weather-service";

export const dynamic = "force-dynamic";

/**
 * GET /api/weather?lat&lon|ruta_id|slug&fecha&hora_inicio&duracion_h
 * Previsión para la franja de la salida y un `resumen` orientado a decisión.
 */
export async function GET(req: NextRequest) {
  const inicio = performance.now();
  let rutaId: string | null = null;
  try {
    const q = parseQuery(req.nextUrl, WeatherQuerySchema);
    const fecha = q.fecha ?? hoyMadrid();
    checkFecha(fecha);

    let punto = q.lat !== undefined && q.lon !== undefined ? { lat: q.lat, lon: q.lon } : null;
    let ruta: { id: string; slug: string; nombre: string; altitud_max_m: number | null; duracion_estimada_min: number | null } | null = null;
    const ref = q.ruta_id ?? q.id;
    if (ref || q.slug) {
      const r = await getFicha({ id: ref, slug: q.slug }, false);
      rutaId = r.id;
      ruta = { id: r.id, slug: r.slug, nombre: r.nombre, altitud_max_m: r.altitud_max_m, duracion_estimada_min: r.duracion_estimada_min };
      if (!punto && r.inicio_lat !== null && r.inicio_lon !== null) punto = { lat: r.inicio_lat, lon: r.inicio_lon };
    }
    if (!punto) throw new ApiError("no_encontrado", "La ruta no tiene punto de inicio; pasa lat y lon.");

    // Duración por defecto: la estimada de la ruta + 20 % de paradas (redondeo a 0,5 h); si no, 4 h.
    const duracionH =
      q.duracion_h ??
      (ruta?.duracion_estimada_min ? Math.max(1, Math.round(((ruta.duracion_estimada_min * 1.2) / 60) * 2) / 2) : 4);
    const horaInicio = q.hora_inicio ?? "09:00";

    const { forecast, cache } = await getForecast(punto, fecha);
    const s = summarizeWeather({ forecast, horaInicio, duracionH, altitudMaxM: ruta?.altitud_max_m ?? null });

    const body = {
      consulta: {
        fecha,
        hora_inicio: horaInicio,
        duracion_h: duracionH,
        duracion_por_defecto: q.duracion_h === undefined,
        punto: { lat: punto.lat, lon: punto.lon, elevacion_modelo_m: forecast.elevation ?? null },
        ruta: ruta ? { id: ruta.id, slug: ruta.slug, nombre: ruta.nombre, altitud_max_m: ruta.altitud_max_m } : null,
      },
      unidades: { temperatura: "°C", viento: "km/h", precipitacion: "mm", probabilidad: "%", horas: "hora local Europe/Madrid" },
      franja: s.franja,
      resumen: s.resumen,
      horas: s.horas,
      cache: { hit: cache.hit, obtenido_en: cache.fetched_at },
      meta: meta([META_FUENTES.openMeteo]),
    };
    registrarConsulta(req, {
      endpoint: "/api/weather",
      intencion: "clima",
      ruta_id: rutaId,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: 200,
      inicio,
      respuesta_resumen: { banderas: s.resumen.banderas, cache_hit: cache.hit },
    });
    return ok(body);
  } catch (e) {
    const res = fail(e);
    registrarConsulta(req, {
      endpoint: "/api/weather",
      intencion: "clima",
      ruta_id: rutaId,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: res.status,
      inicio,
    });
    return res;
  }
}

export const OPTIONS = options;
