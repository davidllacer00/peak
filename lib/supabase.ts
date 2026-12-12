import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "./env";

/**
 * Clientes de Supabase para el SERVIDOR (route handlers). Nunca importar desde
 * componentes de cliente: el import "server-only" rompe el build si se intenta.
 *
 *  · publicClient(): clave anon → lecturas del catálogo, sujetas a RLS.
 *  · serviceClient(): service role → caché de clima y log de consultas. Null si no hay clave.
 */
const opts = { auth: { persistSession: false, autoRefreshToken: false } } as const;

let anon: SupabaseClient | null = null;
let service: SupabaseClient | null | undefined;

export function publicClient(): SupabaseClient {
  if (!anon) {
    const env = getEnv();
    anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts);
  }
  return anon;
}

export function serviceClient(): SupabaseClient | null {
  if (service === undefined) {
    const env = getEnv();
    service = env.SUPABASE_SERVICE_ROLE_KEY
      ? createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, opts)
      : null;
  }
  return service;
}
