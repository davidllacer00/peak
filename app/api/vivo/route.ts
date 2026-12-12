import type { NextRequest } from "next/server";
import { ApiError, META_FUENTES, fail, meta, ok, options } from "@/lib/http";
import { vivoRoute, vivoRoutes } from "@/lib/peak/vivo";

export const dynamic = "force-dynamic";

/** GET /api/vivo (listado) · /api/vivo?id=osm-<relación> (recorrido). Datos en directo de OpenStreetMap. */
export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (id) {
      const ruta = await vivoRoute(id);
      if (!ruta) throw new ApiError("no_encontrado", "Esa ruta no está en el catálogo.");
      return ok({ ruta, meta: meta([META_FUENTES.osm]) }, { cacheSeconds: 3600 });
    }
    const rutas = await vivoRoutes();
    if (rutas.length === 0) throw new ApiError("servicio_externo", "No se ha podido consultar OpenStreetMap.");
    return ok({ rutas, meta: meta([META_FUENTES.osm]) }, { cacheSeconds: 3600 });
  } catch (e) {
    return fail(e);
  }
}

export const OPTIONS = options;
