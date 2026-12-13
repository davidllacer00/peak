"use client";

import Link from "next/link";
import { useState } from "react";
import { usePreferencias } from "@/lib/preferencias";
import { supabase } from "@/lib/peak/supabase";
import { Icono } from "./iconos";
import { Foto } from "./ui/Foto";

export const field = "field mt-1 block w-full";

function explain(code: string | undefined): string {
  if (code === "invalid_credentials") return "El correo o la contraseña no coinciden.";
  if (code === "email_not_confirmed") return "Falta confirmar el correo: mira tu bandeja de entrada.";
  if (code === "weak_password") return "Esa contraseña es muy floja. Ponle más letras y algún número.";
  if (code === "over_email_send_rate_limit") return "Demasiados correos seguidos. Espera un rato y prueba otra vez.";
  if (code === "email_address_not_authorized") return "El servidor de correo de pruebas no deja escribir a esa dirección todavía.";
  return "No ha podido ser. Revisa los datos e inténtalo otra vez.";
}

export function AuthForm() {
  const { preferencias: { completado } } = usePreferencias();
  const [signUp, setSignUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ver, setVer] = useState(false);

  async function submit(form: FormData) {
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    const { data, error } = signUp
      ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: `${window.location.origin}/cuenta` } })
      : await supabase.auth.signInWithPassword(credentials);
    setBusy(false);
    if (error) setMessage(explain(error.code));
    else if (signUp && !data.session) setMessage("Te hemos mandado un correo. Confirma tu cuenta desde el enlace y vuelve a entrar.");
  }

  const cambiar = (nuevo: boolean) => { setSignUp(nuevo); setMessage(""); };

  return (
    <div className="pantalla-completa grid min-h-dvh lg:grid-cols-2">
      <div className="flex justify-center px-6">
        <form className="entrar flex w-full max-w-sm flex-col gap-4 py-8" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <div className="mt-auto pt-10">
            <h1 className="text-4xl">{signUp ? "Crea tu cuenta" : "Bienvenido de nuevo"}</h1>
            <p className="mt-3 text-lg text-ink-soft">{signUp ? "Para guardar tus viajes y maletas." : "Entra para seguir tu aventura."}</p>
          </div>
          <input className="campo mt-3" type="email" name="email" aria-label="Correo" placeholder="Correo" autoComplete="email" required />
          <div className="relative">
            <input className="campo pr-14" type={ver ? "text" : "password"} name="password" aria-label="Contraseña" placeholder="Contraseña" minLength={8} autoComplete={signUp ? "new-password" : "current-password"} required />
            <button type="button" className="absolute inset-y-0 right-2 grid w-11 cursor-pointer place-items-center text-ink-soft" aria-label="Enseñar la contraseña" aria-pressed={ver} onClick={() => setVer(!ver)}><Icono nombre="ojo" /></button>
          </div>
          {message && <p role="alert" className="rounded-field bg-gold-wash p-3">{message}</p>}
          <button type="submit" className="btn btn-primary mt-2 min-h-14 w-full text-lg" disabled={busy}>
            {busy ? "Un momento…" : signUp ? "Registrarme" : "Entrar"}
          </button>
          {!signUp && <button type="button" className="min-h-11 w-full cursor-pointer text-ink-soft" disabled={busy} onClick={(e) => {
            const correo = e.currentTarget.form?.elements.namedItem("email") as HTMLInputElement;
            if (!supabase || !correo.reportValidity() || !correo.value) return;
            setBusy(true);
            void supabase.auth.resetPasswordForEmail(correo.value, { redirectTo: `${window.location.origin}/cuenta/recuperar` }).then(({ error }) => {
              setBusy(false);
              setMessage(error ? explain(error.code) : "Si esa cuenta existe, te llegará un correo para poner una contraseña nueva.");
            });
          }}>¿Has olvidado la contraseña?</button>}
          <p aria-hidden="true" className="flex items-center gap-3 text-sm text-ink-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">o</p>
          <Link href={completado ? "/" : "/bienvenida"} prefetch={false} className="campo flex min-h-14 items-center justify-center font-bold">Continuar sin cuenta</Link>
          <button type="button" className="mt-auto min-h-11 w-full cursor-pointer pt-4 font-bold text-brand" onClick={() => cambiar(!signUp)}>
            {signUp ? "Ya tengo cuenta" : "Crear una cuenta"}
          </button>
          <p className="text-center text-xs text-ink-soft">Guardamos tu correo, viajes, perfil, favoritas y rutas hechas en Supabase (servidor en la UE) solo para este proyecto académico.</p>
        </form>
      </div>
      <Foto nombre="atardecer" credito className="hidden lg:block" />
    </div>
  );
}
