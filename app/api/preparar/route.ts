import type { NextRequest } from "next/server";
import { z } from "zod";
import medidas from "@/data/medidas-rutas.json";
import { decidir, equipamiento, type RutaMedida } from "@/lib/asesor";
import { ApiError, fail, ok } from "@/lib/http";
import { checkFecha, getForecast } from "@/lib/weather-service";
import { summarizeWeather } from "@/lib/weather-summary";

export const dynamic = "force-dynamic";

const Query = z.object({
  id: z.string().max(80),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("09:00"),
  transporte: z.enum(["coche", "transporte_publico"]).default("coche"),
});
const porId = new Map((medidas as RutaMedida[]).map((m) => [m.id, m]));

/** GET /api/preparar?id&fecha&hora&transporte → tiempo, veredicto y equipo para una ruta medida. */
export async function GET(req: NextRequest) {
  try {
    const parsed = Query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
    if (!parsed.success) throw new ApiError("parametros_invalidos", "Faltan datos o alguno no es válido.");
    const q = parsed.data;
    checkFecha(q.fecha);
    const m = porId.get(q.id);
    if (!m) throw new ApiError("no_encontrado", "Aún no tenemos medidas de esta ruta, así que no puedo calcular la preparación.");
    const { forecast } = await getForecast(m.inicio, q.fecha);
    const duracionH = Math.max(1, Math.round((m.duracionMin * 1.2) / 30) / 2);
    const s = summarizeWeather({ forecast, horaInicio: q.hora, duracionH, altitudMaxM: m.altitudMaxM });
    return ok({ ...decidir(s.resumen, s.horas.map((h) => h.cielo)), tiempo: s.resumen, fin: s.franja.fin, equipo: equipamiento(s.resumen, m, q.transporte) });
  } catch (e) {
    return fail(e);
  }
}
