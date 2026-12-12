import "server-only";
import { after, type NextRequest } from "next/server";
import { serviceClient } from "./supabase";

/**
 * Registra cada llamada en consultas_agente DESPUÉS de responder (no añade latencia).
 * Cabeceras opcionales: X-Canal (api|elevenlabs|web|test) y X-Session-Id.
 */
export function registrarConsulta(
  req: NextRequest,
  datos: {
    endpoint: string;
    intencion: string;
    ruta_id?: string | null;
    parametros: Record<string, unknown>;
    estado_http: number;
    inicio: number;
    respuesta_resumen?: Record<string, unknown> | null;
  },
): void {
  const canalHdr = req.headers.get("x-canal");
  const canal = canalHdr && ["api", "elevenlabs", "web", "test"].includes(canalHdr) ? canalHdr : "api";
  const sesion = req.headers.get("x-session-id")?.slice(0, 120) ?? null;
  const latencia_ms = Math.round(performance.now() - datos.inicio);
  after(async () => {
    const sb = serviceClient();
    if (!sb) return;
    const { error } = await sb.from("consultas_agente").insert({
      canal,
      sesion_id: sesion,
      endpoint: datos.endpoint,
      intencion: datos.intencion,
      ruta_id: datos.ruta_id ?? null,
      parametros: datos.parametros,
      herramientas_llamadas: [datos.endpoint],
      respuesta_resumen: datos.respuesta_resumen ?? null,
      estado_http: datos.estado_http,
      latencia_ms,
    });
    if (error) console.warn("[consultas_agente]", error.message);
  });
}
