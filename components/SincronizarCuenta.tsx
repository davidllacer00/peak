"use client";

import { useEffect } from "react";
import { AVISO_PENDIENTE } from "@/lib/pendientes";

/** No pinta nada. Con sesión abierta, mantiene al día la copia de la cuenta. */
export function SincronizarCuenta() {
  useEffect(() => {
    let parado = false;
    let limpiar = () => {};
    // Se carga aparte para no retrasar la primera pantalla.
    void Promise.all([import("@/lib/peak/supabase"), import("@/lib/peak/cuenta")]).then(([{ supabase }, { sincronizar }]) => {
      if (parado || !supabase) return;
      let usuario: string | undefined;
      let turno = Promise.resolve();
      let espera: number | undefined;
      const lanzar = (completo: boolean) => {
        // De una en una, para que dos envíos no se pisen.
        turno = turno.then(() => usuario ? sincronizar(supabase, usuario, completo) : undefined)
          .catch((error: unknown) => console.warn("PEAK: la cuenta no se ha podido actualizar.", error));
      };
      const cambio = () => {
        window.clearTimeout(espera);
        espera = window.setTimeout(() => lanzar(false), 800);
      };
      const conexion = () => lanzar(true);
      const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
        const nuevo = sesion?.user.id;
        if (nuevo === usuario) return;
        usuario = nuevo;
        // Fuera del aviso de Supabase: llamarle desde dentro lo bloquea.
        if (nuevo) window.setTimeout(() => lanzar(true), 0);
      });
      window.addEventListener(AVISO_PENDIENTE, cambio);
      window.addEventListener("online", conexion);
      limpiar = () => {
        data.subscription.unsubscribe();
        window.clearTimeout(espera);
        window.removeEventListener(AVISO_PENDIENTE, cambio);
        window.removeEventListener("online", conexion);
      };
    });
    return () => { parado = true; limpiar(); };
  }, []);
  return null;
}
