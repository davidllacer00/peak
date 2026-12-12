"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/peak/supabase";
import { AuthForm } from "./AuthForm";

/** Enseña el contenido solo con sesión iniciada; si no, el formulario de entrada. */
export function AccountShell({ children }: { children: (user: User) => React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return <p className="ticket p-5">Las cuentas no están configuradas todavía (faltan las variables de Supabase).</p>;
  if (user === undefined) return <p role="status">Un momento…</p>;
  if (!user) return <AuthForm />;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Dentro como <strong>{user.email}</strong></p>
        <button type="button" className="btn btn-outline" onClick={() => void supabase?.auth.signOut()}>Salir</button>
      </div>
      {children(user)}
    </>
  );
}
