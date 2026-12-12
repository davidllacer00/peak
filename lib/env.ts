import { z } from "zod";

/**
 * Variables de entorno validadas. La service role key es opcional para que la API
 * pueda arrancar en modo solo-lectura (sin caché de clima ni log de consultas).
 */
const EnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url({ message: "NEXT_PUBLIC_SUPABASE_URL debe ser una URL" }),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20, { message: "Falta NEXT_PUBLIC_SUPABASE_ANON_KEY" }),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  OPEN_METEO_BASE_URL: z.string().url().default("https://api.open-meteo.com"),
});
export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    OPEN_METEO_BASE_URL: process.env.OPEN_METEO_BASE_URL || undefined,
  });
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuración incompleta: ${msg}`);
  }
  cached = parsed.data;
  return cached;
}
