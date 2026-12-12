import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Se mira antes de crear el cliente, que borra esos datos de la dirección. */
export const llegaDeRecuperacion = typeof window !== "undefined" && window.location.hash.includes("type=recovery");

/** null si faltan las variables de entorno. La seguridad la ponen las reglas RLS de la base de datos. */
export const supabase = url && key ? createClient(url, key) : null;
