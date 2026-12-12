"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { llegaDeRecuperacion, supabase } from "@/lib/peak/supabase";
import { field } from "../AuthForm";

/** Se llega aquí desde el enlace del correo de recuperación, que abre una sesión temporal. */
export function NuevaClave() {
  const [sesion, setSesion] = useState<boolean>();
  const [mensaje, setMensaje] = useState("");
  const [hecho, setHecho] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let recuperando = llegaDeRecuperacion;
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      // Una sesión normal no basta: hay que venir del enlace del correo.
      if (evento === "PASSWORD_RECOVERY") recuperando = true;
      setSesion(recuperando && Boolean(s));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function guardar(form: FormData) {
    if (!supabase) return;
    setMensaje("Guardando…");
    const { error } = await supabase.auth.updateUser({ password: String(form.get("password")) });
    if (error) setMensaje(error.code === "weak_password" ? "Esa contraseña es muy floja." : error.code === "same_password" ? "Es la misma que ya tenías." : "No ha podido ser. Pide un correo nuevo.");
    else { setHecho(true); setMensaje("Contraseña cambiada."); }
  }

  return <div className="mx-auto max-w-md px-4 py-10">
    <div className="ticket space-y-4 p-6">
      <h1 className="text-3xl">Contraseña nueva</h1>
      {!supabase ? <p>Las cuentas no están configuradas.</p> : sesion === false ? <p>Aquí se llega desde el enlace del correo de recuperación. Si el tuyo ya no vale, pide otro desde la pantalla de entrada.</p> : !hecho && <form onSubmit={(e) => { e.preventDefault(); void guardar(new FormData(e.currentTarget)); }}>
        <label className="block font-bold">Contraseña nueva<input className={field} type="password" name="password" minLength={8} autoComplete="new-password" required /></label>
        <button type="submit" className="btn btn-primary mt-4 w-full">Guardar</button>
      </form>}
      <p role="status">{mensaje}</p>
      <Link href="/cuenta" className="chip">Ir a mis viajes</Link>
    </div>
  </div>;
}
