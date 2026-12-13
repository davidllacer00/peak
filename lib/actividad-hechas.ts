"use client";

/** Tu actividad real: las rutas marcadas como hechas. Sin ninguna, todo está a cero. */
import { useMemo } from "react";
import medidas from "../data/medidas-rutas.json";
import type { Actividad } from "./demo/datos";
import { useHechas, type Hecha } from "./hechas";

const minutos = new Map(medidas.map((m) => [m.id, m.duracionMin]));

/** Distancia, subida y tiempo son los de la ficha; una ruta sin medir no suma tiempo. */
export function actividadesDe(hechas: readonly Hecha[]): Actividad[] {
  return hechas.map((h) => {
    const min = minutos.get(h.ruta) ?? 0;
    return { id: h.id, fecha: h.fecha, km: h.km, desnivelM: h.desnivelM, minutos: min,
      ruta: { id: h.ruta, nombre: h.nombre, zona: h.zona, km: h.km, desnivelM: h.desnivelM, duracionMin: min } };
  });
}

export function useActividades() {
  const hechas = useHechas();
  return useMemo(() => actividadesDe(hechas), [hechas]);
}
