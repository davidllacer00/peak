import type { NextRequest } from "next/server";
import { RoutesQuerySchema } from "@/lib/api-schemas";
import { registrarConsulta } from "@/lib/consultas";
import { META_FUENTES, fail, meta, ok, options, parseQuery } from "@/lib/http";
import { buscarRutas, toResumen } from "@/lib/rutas";

export const dynamic = "force-dynamic";

/**
 * GET /api/routes  — listado filtrado y paginado (v_rutas_resumen vía RPC buscar_rutas).
 * Filtros: km_min, km_max, desnivel_min, desnivel_max, dificultad (csv), provincia, circular,
 * apta_perros, apta_ninos, tipo_terreno (csv, alguno), evitar_terreno (csv), mes, q,
 * cerca_de=lat,lon (o lat&lon) + radio_km, orden, dir, pagina, por_pagina.
 */
export async function GET(req: NextRequest) {
  const inicio = performance.now();
  try {
    const q = parseQuery(req.nextUrl, RoutesQuerySchema);
    const origen = q.cerca_de ? { lat: q.cerca_de[0], lon: q.cerca_de[1] } : q.lat !== undefined && q.lon !== undefined ? { lat: q.lat, lon: q.lon } : null;
    const orden = q.orden ?? (origen ? "cercania" : "nombre");

    const { total, rows } = await buscarRutas({
      p_km_min: q.km_min,
      p_km_max: q.km_max,
      p_desnivel_min: q.desnivel_min,
      p_desnivel_max: q.desnivel_max,
      p_dificultades: q.dificultad,
      p_provincia: q.provincia,
      p_circular: q.circular,
      p_apta_perros: q.apta_perros,
      p_apta_ninos: q.apta_ninos,
      p_tipo_terreno: q.tipo_terreno,
      p_evitar_terreno: q.evitar_terreno,
      p_mes: q.mes,
      p_texto: q.q,
      p_cerca_lat: origen?.lat,
      p_cerca_lon: origen?.lon,
      p_radio_km: q.radio_km,
      p_orden: orden,
      p_descendente: q.dir === "desc",
      p_limite: q.por_pagina,
      p_desplazamiento: (q.pagina - 1) * q.por_pagina,
    });

    const filtros = Object.fromEntries(
      Object.entries({ ...q, orden, pagina: undefined, por_pagina: undefined }).filter(([, v]) => v !== undefined),
    );
    const body = {
      total,
      pagina: q.pagina,
      por_pagina: q.por_pagina,
      paginas: Math.max(1, Math.ceil(total / q.por_pagina)),
      filtros_aplicados: filtros,
      unidades: { distancia: "km", desnivel: "m", duracion: "min (MIDE, sin paradas)" },
      rutas: rows.map(toResumen),
      meta: meta([META_FUENTES.osm]),
    };
    registrarConsulta(req, {
      endpoint: "/api/routes",
      intencion: "buscar_rutas",
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: 200,
      inicio,
      respuesta_resumen: { total, slugs: rows.slice(0, 10).map((r) => r.slug) },
    });
    return ok(body, { cacheSeconds: 120 });
  } catch (e) {
    const res = fail(e);
    registrarConsulta(req, {
      endpoint: "/api/routes",
      intencion: "buscar_rutas",
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: res.status,
      inicio,
    });
    return res;
  }
}

export const OPTIONS = options;
