import type { NextRequest } from "next/server";
import { RouteQuerySchema } from "@/lib/api-schemas";
import { registrarConsulta } from "@/lib/consultas";
import { fail, meta, ok, options, parseQuery } from "@/lib/http";
import { fmtDuracion, fraseResumen, getConsejos, getFicha, getPerfil, getPois } from "@/lib/rutas";

export const dynamic = "force-dynamic";

/**
 * GET /api/route?id=<uuid> | ?slug=<slug>  [&incluir=perfil,track]
 * Ficha completa: datos agrupados, puntos de interés, consejos aprobados, GPX y atribución.
 */
export async function GET(req: NextRequest) {
  const inicio = performance.now();
  let rutaId: string | null = null;
  try {
    const q = parseQuery(req.nextUrl, RouteQuerySchema);
    const incluir = new Set(q.incluir ?? []);
    const r = await getFicha({ id: q.id ?? q.ruta_id, slug: q.slug }, incluir.has("track"));
    rutaId = r.id;
    const [pois, consejos, perfil] = await Promise.all([
      getPois(r.id),
      getConsejos(r.id),
      incluir.has("perfil") ? getPerfil(r.id) : Promise.resolve(null),
    ]);

    const fuentes = pois.filter((p) => p.tipo === "fuente");
    const body = {
      ruta: {
        id: r.id,
        slug: r.slug,
        nombre: r.nombre,
        codigo_oficial: r.codigo_oficial,
        descripcion: r.descripcion,
        resumen: fraseResumen(r),
        ubicacion: {
          provincia: r.provincia,
          comarca: r.comarca,
          municipio_inicio: r.municipio_inicio,
          espacio_natural: r.espacio_natural,
          inicio: r.inicio_lat !== null && r.inicio_lon !== null ? { lat: r.inicio_lat, lon: r.inicio_lon } : null,
          fin: r.fin_lat !== null && r.fin_lon !== null ? { lat: r.fin_lat, lon: r.fin_lon } : null,
        },
        metricas: {
          distancia_km: r.distancia_km,
          desnivel_pos_m: r.desnivel_pos_m,
          desnivel_neg_m: r.desnivel_neg_m,
          altitud_min_m: r.altitud_min_m,
          altitud_max_m: r.altitud_max_m,
          pendiente_media_pct: r.pendiente_media_pct,
          pendiente_max_pct: r.pendiente_max_pct,
          duracion_estimada_min: r.duracion_estimada_min,
          duracion_estimada_texto: fmtDuracion(r.duracion_estimada_min),
          duracion_metodo: `${r.duracion_metodo} (en movimiento, sin paradas)`,
          circular: r.circular,
        },
        dificultad: {
          nivel: r.dificultad,
          tecnica_1a5: r.dificultad_tecnica,
          esfuerzo_1a5: r.esfuerzo_fisico,
        },
        terreno: { tipos: r.tipo_terreno, dominante: r.superficie_dominante },
        condiciones: {
          exposicion_sol: r.exposicion_sol,
          sombra_pct: r.sombra_pct,
          agua_disponible: r.agua_disponible,
          agua_notas: r.agua_notas,
          fuentes_en_ruta: fuentes.length,
          cobertura_movil: r.cobertura_movil,
          orientacion_predominante: r.orientacion_predominante,
        },
        epoca: { mejores_meses: r.mejor_epoca, meses_a_evitar: r.meses_a_evitar },
        riesgos: r.riesgos,
        aptitud: { perros: r.apta_perros, ninos: r.apta_ninos },
        acceso: {
          aparcamiento: r.aparcamiento_desc,
          aparcamiento_coste_eur: r.aparcamiento_coste_eur,
          aparcamiento_plazas_aprox: r.aparcamiento_plazas_aprox,
          transporte_publico: r.transporte_publico,
        },
        comunidad: {
          n_ejecuciones: r.n_ejecuciones,
          valoracion_media: r.valoracion_media,
          tiempo_real_medio_min: r.tiempo_real_medio_min,
        },
        calidad: {
          verificada: r.verificada,
          campos_pendientes: r.campos_pendientes,
          elevacion_fuente: r.elevacion_fuente,
          actualizada: r.updated_at,
        },
      },
      puntos_interes: pois.map((p) => ({
        tipo: p.tipo,
        nombre: p.nombre,
        km: p.distancia_desde_inicio_km,
        a_m_del_track: p.distancia_al_track_m,
        lat: p.lat,
        lon: p.lon,
        notas: p.notas,
        fuente: p.fuente,
      })),
      consejos: consejos.map((c) => ({
        id: c.id,
        texto: c.texto,
        tipo: c.tipo,
        temporadas: c.temporadas,
        basado_en: c.basado_en,
        votos_utiles: c.votos_utiles,
        origen: c.origen,
        autor: c.autor_nombre,
      })),
      ...(perfil ? { perfil } : {}),
      ...(incluir.has("track") ? { track: r.track_geojson } : {}),
      gpx: { url: r.gpx_url },
      fuente: { nombre: r.fuente, url: r.fuente_url, licencia: r.licencia, atribucion: r.atribucion },
      meta: meta([r.atribucion]),
    };
    registrarConsulta(req, {
      endpoint: "/api/route",
      intencion: "ficha_ruta",
      ruta_id: r.id,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: 200,
      inicio,
    });
    return ok(body, { cacheSeconds: 300 });
  } catch (e) {
    const res = fail(e);
    registrarConsulta(req, {
      endpoint: "/api/route",
      intencion: "ficha_ruta",
      ruta_id: rutaId,
      parametros: Object.fromEntries(req.nextUrl.searchParams),
      estado_http: res.status,
      inicio,
    });
    return res;
  }
}

export const OPTIONS = options;
