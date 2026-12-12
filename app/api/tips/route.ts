import type { NextRequest } from "next/server";
import { TipsQuerySchema, estacionDe } from "@/lib/api-schemas";
import { registrarConsulta } from "@/lib/consultas";
import { fail, meta, ok, options, parseQuery } from "@/lib/http";
import { getConsejos, getFicha } from "@/lib/rutas";

export const dynamic = "force-dynamic";

/**
 * GET /api/tips?ruta_id=<uuid>|slug=<slug>[&tipo=agua][&temporada=invierno|&fecha=YYYY-MM-DD]
 * Consejos aprobados de una ruta, los más votados primero. `fecha` deduce la temporada.
 */
export async function GET(req: NextRequest) {
  const inicio = performance.now();
  let rutaId: string | null = null;
  try {
    const q = parseQuery(req.nextUrl, TipsQuerySchema);
    const r = await getFicha({ id: q.ruta_id ?? q.id, slug: q.slug }, false);
    rutaId = r.id;
    const temporada = q.temporada ?? (q.fecha ? estacionDe(q.fecha) : undefined);
    const consejos = await getConsejos(r.id, { tipo: q.tipo, temporada });
    registrarConsulta(req, {
      endpoint: "/api/tips",
      intencion: "consejos",
      ruta_id: r.id,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: 200,
      inicio,
    });
    return ok(
      {
        ruta: { id: r.id, slug: r.slug, nombre: r.nombre },
        filtros_aplicados: { tipo: q.tipo ?? null, temporada: temporada ?? null },
        total: consejos.length,
        consejos: consejos.map((c) => ({
          id: c.id,
          texto: c.texto,
          tipo: c.tipo,
          temporadas: c.temporadas,
          basado_en: c.basado_en,
          votos_utiles: c.votos_utiles,
          origen: c.origen,
          autor: c.autor_nombre,
          url_fuente: c.url_fuente,
        })),
        meta: meta([r.atribucion]),
      },
      { cacheSeconds: 300 },
    );
  } catch (e) {
    const res = fail(e);
    registrarConsulta(req, {
      endpoint: "/api/tips",
      intencion: "consejos",
      ruta_id: rutaId,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: res.status,
      inicio,
    });
    return res;
  }
}

export const OPTIONS = options;
