"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/peak/supabase";
import { Icono } from "./iconos";
import { Logo } from "./Logo";
import { Foto } from "./ui/Foto";
import { Segmentos } from "./ui/Segmentos";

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
      <div className="flex items-center justify-center p-5">
        <form className="ticket w-full max-w-md space-y-4 p-6 sm:p-8" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <Logo />
          <div>
            <h1 className="text-3xl">{signUp ? "Crea tu cuenta" : "Bienvenido de nuevo"}</h1>
            <p className="mt-1 text-ink-soft">{signUp ? "Para guardar tus viajes y maletas." : "Entra para seguir tu aventura."}</p>
          </div>
          <Segmentos titulo="Qué quieres hacer" opciones={[["entrar", "Iniciar sesión"], ["crear", "Registrarme"]]} valor={signUp ? "crear" : "entrar"} elegir={(v) => cambiar(v === "crear")} />
          <label className="block font-bold">Correo
            <input className={field} type="email" name="email" autoComplete="email" required />
          </label>
          <div>
            <label htmlFor="clave" className="block font-bold">Contraseña</label>
            <div className="relative">
              <input id="clave" className={`${field} pr-12`} type={ver ? "text" : "password"} name="password" minLength={8} autoComplete={signUp ? "new-password" : "current-password"} required />
              <button type="button" className="absolute inset-y-0 right-1 grid w-11 cursor-pointer place-items-center text-ink-soft" aria-label="Enseñar la contraseña" aria-pressed={ver} onClick={() => setVer(!ver)}><Icono nombre="ojo" /></button>
            </div>
          </div>
          {message && <p role="alert" className="rounded-field bg-gold-wash p-3">{message}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Un momento…" : signUp ? "Registrarme" : "Entrar"}
          </button>
          {!signUp && <button type="button" className="min-h-11 w-full cursor-pointer underline" disabled={busy} onClick={(e) => {
            const correo = e.currentTarget.form?.elements.namedItem("email") as HTMLInputElement;
            if (!supabase || !correo.reportValidity() || !correo.value) return;
            setBusy(true);
            void supabase.auth.resetPasswordForEmail(correo.value, { redirectTo: `${window.location.origin}/cuenta/recuperar` }).then(({ error }) => {
              setBusy(false);
              setMessage(error ? explain(error.code) : "Si esa cuenta existe, te llegará un correo para poner una contraseña nueva.");
            });
          }}>He olvidado la contraseña</button>}
          <Link href="/" prefetch={false} className="btn btn-outline w-full">Continuar sin cuenta</Link>
          <p className="text-sm text-ink-soft">Guardamos tu correo y tus viajes en Supabase (servidor en la UE) solo para este proyecto académico.</p>
        </form>
      </div>
      <Foto nombre="atardecer" credito className="hidden lg:block" />
    </div>
  );
}
