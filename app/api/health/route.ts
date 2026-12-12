import { fail, ok, options } from "@/lib/http";
import { publicClient, serviceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/** GET /api/health — comprueba configuración y conexión con la base de datos. */
export async function GET() {
  try {
    const { count, error } = await publicClient().from("rutas").select("id", { count: "exact", head: true });
    return ok({
      estado: error ? "degradado" : "ok",
      base_de_datos: error ? `error: ${error.message}` : "ok",
      rutas_publicadas: count ?? null,
      cache_clima_y_log: serviceClient() ? "activos" : "desactivados (falta SUPABASE_SERVICE_ROLE_KEY)",
    });
  } catch (e) {
    return fail(e);
  }
}

export const OPTIONS = options;
