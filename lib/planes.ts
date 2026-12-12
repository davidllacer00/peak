"use client";

/** Planificaciones guardadas en este navegador. */
import { useMemo } from "react";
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
const valido = (p: Plan) => typeof p.id === "string" && typeof p.nombre === "string" && typeof p.rutaId === "string" && typeof p.fecha === "string" && typeof p.hora === "string" && Array.isArray(p.puntos);

export function usePlanes() {
  const [todos, fijar, listo] = useLocal<Plan[]>("peak:planes", NINGUNO);
  const planes = useMemo(() => todos.filter(valido), [todos]);
  return [planes, fijar, listo] as const;
}
