import type { NextRequest } from "next/server";
import { z } from "zod";
import { avisoHoraPasada, decidir, elegir, equipamiento, exigirDatos, ordenar, porQue, type RutaMedida } from "@/lib/asesor";
import { ApiError, fail, ok } from "@/lib/http";
import { vivoRoute } from "@/lib/peak/vivo";
import type { RouteDetail } from "@/lib/peak/types";
import { checkFecha, getForecast } from "@/lib/weather-service";
import { summarizeWeather } from "@/lib/weather-summary";

export const dynamic = "force-dynamic";

const Query = z.object({
  zona: z.string().max(80).default(""),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  nivel: z.enum(["tranquilo", "normal", "fuerte"]),
  transporte: z.enum(["coche", "transporte_publico"]),
});

/** El recorrido solo sirve para pintar el mapa: si no llega, la recomendación sale igual. */
async function conMapa(m: RutaMedida): Promise<RouteDetail> {
  const ruta = await vivoRoute(m.id).catch(() => null);
  return ruta ?? { id: m.id, name: m.nombre, km: m.km, elevationGain: m.desnivelM, difficulty: null, province: m.zona, track: [], tips: [] };
}

/** GET /api/asesor?zona&fecha&hora&nivel&transporte → ruta recomendada, veredicto y equipo. */
export async function GET(req: NextRequest) {
  try {
    const parsed = Query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
    if (!parsed.success) throw new ApiError("parametros_invalidos", "Faltan respuestas o alguna no es válida.");
    const q = parsed.data;
    checkFecha(q.fecha);

    const { rutas, aviso } = elegir(q.zona, q.nivel);
    const conTiempo = await Promise.all(
      rutas.map(async (m) => {
        const [ruta, { forecast }] = await Promise.all([conMapa(m), getForecast(m.inicio, q.fecha)]);
        // Se añade un 20 % de paradas.
        const duracionH = Math.max(1, Math.round((m.duracionMin * 1.2) / 30) / 2);
        const s = summarizeWeather({ forecast, horaInicio: q.hora, duracionH, altitudMaxM: m.altitudMaxM });
        const { veredicto, motivos } = exigirDatos(decidir(s.resumen, s.horas.map((h) => h.cielo)), s.horas);
        return {
          ruta,
          medidas: m,
          veredicto,
          motivos,
          tiempo: s.resumen,
          fin: s.franja.fin,
          equipo: equipamiento(s.resumen, m, q.transporte),
        };
      }),
    );
    const ordenadas = ordenar(conTiempo, q.nivel);
    const razones = porQue(ordenadas.map((o) => ({ ...o, zona: o.medidas.zona })), q.zona, q.nivel, q.transporte);
    const [recomendada, ...alternativas] = ordenadas.map((o, i) => ({ ...o, porQue: razones[i]! }));
    const avisoFinal = [avisoHoraPasada(q.fecha, q.hora), aviso].filter(Boolean).join(" ");
    return ok({ aviso: avisoFinal, recomendada: recomendada!, alternativas });
  } catch (e) {
    return fail(e);
  }
}
