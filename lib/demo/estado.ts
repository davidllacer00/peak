"use client";

/** Estado de las demos: separado de lo real por prefijo y reiniciable de golpe. */
import { borrarLocal, useLocal } from "../local";

export const PREFIJO_DEMO = "peak:demo:";
/** Interruptor general de las demos (no lleva el prefijo: reiniciar no lo cambia). */
export const CLAVE_DEMOS_ACTIVAS = "peak:demos-activas";

export function useDemo<T>(clave: string, inicial: T) {
  return useLocal<T>(PREFIJO_DEMO + clave, inicial);
}

export const reiniciarDemos = () => borrarLocal(PREFIJO_DEMO);
