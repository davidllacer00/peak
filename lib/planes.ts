"use client";

/** Planificaciones guardadas en este navegador. */
import { useLocal } from "./local";

export interface Plan {
  id: string;
  nombre: string;
  rutaId: string;
  fecha: string;
  hora: string;
  transporte: "coche" | "transporte_publico";
  nota: string;
  puntos: [number, number][];
}
const NINGUNO: Plan[] = [];
export const usePlanes = () => useLocal<Plan[]>("peak:planes", NINGUNO);
