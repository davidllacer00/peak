import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** null si faltan las variables de entorno. La seguridad la ponen las reglas RLS de la base de datos. */
export const supabase = url && key ? createClient(url, key) : null;
