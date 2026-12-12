"use client";

import { useState } from "react";
import { supabase } from "@/lib/peak/supabase";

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

  return (
    <form className="ticket mx-auto max-w-md p-6" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
      <h2 className="text-3xl">{signUp ? "Crea tu cuenta" : "Entra en tu PEAK"}</h2>
      <p className="mt-2 text-ink-soft">Para que Tío Pepe te guarde los viajes y las maletas.</p>
      <label className="mt-5 block font-bold">Correo
        <input className={field} type="email" name="email" autoComplete="email" required />
      </label>
      <label className="mt-4 block font-bold">Contraseña
        <input className={field} type="password" name="password" minLength={8} autoComplete={signUp ? "new-password" : "current-password"} required />
      </label>
      {message && <p role="alert" className="mt-4 rounded-field bg-gold-wash p-3">{message}</p>}
      <button type="submit" className="btn btn-primary mt-5 w-full" disabled={busy}>
        {busy ? "Un momento…" : signUp ? "Registrarme" : "Entrar"}
      </button>
      {!signUp && <button type="button" className="mt-2 min-h-11 w-full cursor-pointer underline" disabled={busy} onClick={(e) => {
        const correo = e.currentTarget.form?.elements.namedItem("email") as HTMLInputElement;
        if (!supabase || !correo.reportValidity() || !correo.value) return;
        setBusy(true);
        void supabase.auth.resetPasswordForEmail(correo.value, { redirectTo: `${window.location.origin}/cuenta/recuperar` }).then(({ error }) => {
          setBusy(false);
          setMessage(error ? explain(error.code) : "Si esa cuenta existe, te llegará un correo para poner una contraseña nueva.");
        });
      }}>He olvidado la contraseña</button>}
      <button type="button" className="mt-3 min-h-11 w-full cursor-pointer underline" onClick={() => { setSignUp(!signUp); setMessage(""); }}>
        {signUp ? "Ya tengo cuenta" : "Soy nuevo: crear cuenta"}
      </button>
      <p className="mt-3 text-sm text-ink-soft">Guardamos tu correo y tus viajes en Supabase (servidor en la UE) solo para este proyecto académico.</p>
    </form>
  );
}
