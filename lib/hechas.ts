"use client";

/** Rutas que la persona dice haber hecho (botón «La he hecho»). Distancia y subida son las de la ficha. */
import { useMemo } from "react";
import { guardarLocal, interpretar, useLocal } from "./local";
import { anotar } from "./pendientes";

export const CLAVE_HECHAS = "peak:hechas";

export interface Hecha { id: string; ruta: string; fecha: string; nombre: string; zona: string; km: number; desnivelM: number; }

const NINGUNA: Hecha[] = [];
const esHecha = (h: Hecha) => typeof h.id === "string" && typeof h.ruta === "string" && typeof h.fecha === "string" && Number.isFinite(h.km) && Number.isFinite(h.desnivelM);

export function leerHechas(): Hecha[] {
  try {
    return interpretar(window.localStorage.getItem(CLAVE_HECHAS), NINGUNA).filter(esHecha);
  } catch {
    return [];
  }
}

/** Fecha de hoy en la hora del propio aparato, como AAAA-MM-DD. */
export function hoy(ahora = new Date()) {
  return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function sumar(hechas: readonly Hecha[]) {
  return hechas.reduce((t, h) => ({ rutas: t.rutas + 1, km: t.km + h.km, desnivelM: t.desnivelM + h.desnivelM }), { rutas: 0, km: 0, desnivelM: 0 });
}

export function useHechas() {
  const [guardadas] = useLocal(CLAVE_HECHAS, NINGUNA);
  return useMemo(() => guardadas.filter(esHecha), [guardadas]);
}

export function marcarHecha(datos: Omit<Hecha, "id" | "fecha">) {
  const nueva: Hecha = { ...datos, id: crypto.randomUUID(), fecha: hoy() };
  guardarLocal(CLAVE_HECHAS, [nueva, ...leerHechas()]);
  anotar(`hecha:${nueva.id}`);
}

export function quitarHecha(id: string) {
  guardarLocal(CLAVE_HECHAS, leerHechas().filter((h) => h.id !== id));
  anotar(`hecha:${id}`, false);
}
