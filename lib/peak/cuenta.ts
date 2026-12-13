/** Copia en la cuenta el perfil, las favoritas y las rutas hechas. El navegador sigue siendo lo que se ve. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { CLAVE_HECHAS, leerHechas, type Hecha } from "../hechas";
import { borrarLocal, guardarLocal, interpretar } from "../local";
import { CLAVE_CUENTA, CLAVE_PENDIENTES, leerPendientes } from "../pendientes";
import { CLAVE_PREFERENCIAS, SIN_PREFERENCIAS, type Preferencias } from "../preferencias";
import { favoritasGuardadas, reemplazarFavoritas } from "./favoritas";
import { aFila, aHecha, aPreferencias, filaHecha } from "./filas";

const perfilLocal = () => interpretar(window.localStorage.getItem(CLAVE_PREFERENCIAS), SIN_PREFERENCIAS);
const poner = (perfil: Preferencias) => guardarLocal(CLAVE_PREFERENCIAS, perfil);
const marca = () => window.localStorage.getItem(CLAVE_CUENTA);

function comprobar<T extends { error: unknown }>(respuesta: T): T {
  if (respuesta.error) throw respuesta.error;
  return respuesta;
}

const subirPerfil = async (db: SupabaseClient, usuario: string) =>
  comprobar(await db.from("perfiles").upsert({ ...aFila(perfilLocal()), user_id: usuario, updated_at: new Date().toISOString() }));

const subirFavoritas = async (db: SupabaseClient, usuario: string, rutas: readonly string[]) =>
  comprobar(await db.from("favoritas").upsert(rutas.map((route_id) => ({ user_id: usuario, route_id })), { onConflict: "user_id,route_id", ignoreDuplicates: true }));

const subirHechas = async (db: SupabaseClient, usuario: string, hechas: readonly Hecha[]) =>
  comprobar(await db.from("rutas_hechas").upsert(hechas.map((h) => ({ ...filaHecha(h), user_id: usuario })), { onConflict: "id", ignoreDuplicates: true }));

/** Envía la cola. Lo que falle se queda para la próxima vez. */
async function enviar(db: SupabaseClient, usuario: string) {
  for (const [clave, guardar] of Object.entries(leerPendientes())) {
    const id = clave.slice(clave.indexOf(":") + 1);
    if (clave === "perfil") await subirPerfil(db, usuario);
    else if (clave.startsWith("fav:")) {
      if (guardar) await subirFavoritas(db, usuario, [id]);
      else comprobar(await db.from("favoritas").delete().eq("user_id", usuario).eq("route_id", id));
    } else if (clave.startsWith("hecha:")) {
      const hecha = leerHechas().find((h) => h.id === id);
      if (!guardar) comprobar(await db.from("rutas_hechas").delete().eq("id", id));
      else if (hecha) await subirHechas(db, usuario, [hecha]);
    }
    // Se relee la cola: mientras se enviaba pueden haber llegado cambios nuevos.
    const cola = leerPendientes();
    if (cola[clave] === guardar) {
      delete cola[clave];
      window.localStorage.setItem(CLAVE_PENDIENTES, JSON.stringify(cola));
    }
  }
}

async function traer(db: SupabaseClient) {
  const [perfil, favoritas, hechas] = await Promise.all([
    db.from("perfiles").select("*").maybeSingle(),
    db.from("favoritas").select("route_id").order("created_at"),
    db.from("rutas_hechas").select("*").order("fecha", { ascending: false }),
  ]);
  return {
    perfil: comprobar(perfil).data ? aPreferencias(perfil.data) : null,
    favoritas: (comprobar(favoritas).data ?? []).map((f) => String(f.route_id)),
    hechas: (comprobar(hechas).data ?? []).map(aHecha),
  };
}

/** `completo` trae lo de la cuenta; si no, solo se envía lo pendiente. */
export async function sincronizar(db: SupabaseClient, usuario: string, completo: boolean) {
  const anterior = marca();
  if (anterior && anterior !== usuario) {
    // Otra persona en el mismo navegador: nada de la cuenta anterior se le sube ni se le enseña.
    borrarLocal(CLAVE_PENDIENTES);
    reemplazarFavoritas([]);
    guardarLocal(CLAVE_HECHAS, []);
    poner({ ...SIN_PREFERENCIAS, completado: true });
    window.localStorage.setItem(CLAVE_CUENTA, usuario);
  }

  if (marca() === usuario) {
    await enviar(db, usuario);
    if (!completo && anterior === usuario) return;
  }

  const primera = marca() !== usuario;
  const remoto = await traer(db);

  if (primera) {
    // Primera vez: lo que ya había en el navegador se suma a la cuenta.
    const favoritas = [...favoritasGuardadas()];
    const hechas = leerHechas();
    const local = perfilLocal();
    if (!remoto.perfil && (local.completado || local.nombre)) await subirPerfil(db, usuario);
    if (favoritas.length) await subirFavoritas(db, usuario, favoritas);
    if (hechas.length) await subirHechas(db, usuario, hechas);
    if (remoto.perfil) poner(remoto.perfil);
    reemplazarFavoritas([...new Set([...remoto.favoritas, ...favoritas])]);
    guardarLocal(CLAVE_HECHAS, [...new Map([...remoto.hechas, ...hechas].map((h) => [h.id, h])).values()]);
    window.localStorage.setItem(CLAVE_CUENTA, usuario);
    return;
  }

  // Si ha cambiado algo mientras se descargaba, se envía antes y se vuelve a traer.
  if (Object.keys(leerPendientes()).length) return sincronizar(db, usuario, true);
  if (remoto.perfil) poner(remoto.perfil);
  reemplazarFavoritas(remoto.favoritas);
  guardarLocal(CLAVE_HECHAS, remoto.hechas);
}
