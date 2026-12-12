import type { NextRequest } from "next/server";
import { z } from "zod";
import { ajuste, decidir, elegir, equipamiento, exigirDatos, type RutaMedida } from "@/lib/asesor";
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
    const rango = { ve: 0, cuidado: 1, no_vayas: 2 } as const;
    conTiempo.sort((a, b) => rango[a.veredicto] - rango[b.veredicto] || ajuste(a.medidas, q.nivel) - ajuste(b.medidas, q.nivel));
    return ok({ aviso, recomendada: conTiempo[0]!, alternativas: conTiempo.slice(1) });
  } catch (e) {
    return fail(e);
  }
}
