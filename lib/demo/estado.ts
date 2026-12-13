"use client";

/** Estado de las demos: separado de lo real por prefijo y reiniciable de golpe. */
import { limpiarMedios } from "./medios-publicacion";
import { borrarLocal, useLocal } from "../local";

export const PREFIJO_DEMO = "peak:demo:";
/** Interruptor general de las demos (no lleva el prefijo: reiniciar no lo cambia). */
export const CLAVE_DEMOS_ACTIVAS = "peak:demos-activas";

export function useDemo<T>(clave: string, inicial: T, persistente = false) {
  return useLocal<T>(PREFIJO_DEMO + clave, inicial, persistente);
}

export async function reiniciarDemos() {
  await limpiarMedios();
  borrarLocal(PREFIJO_DEMO);
}
