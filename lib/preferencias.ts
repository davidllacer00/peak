"use client";

/** Preferencias del senderista. Se guardan en este navegador y, si hay cuenta, también en ella. */
import { useCallback, useMemo } from "react";
import type { Nivel, Transporte } from "./asesor";
import { useLocal } from "./local";
import { anotar } from "./pendientes";

export const CLAVE_PREFERENCIAS = "peak:preferencias";

export interface Preferencias {
  completado: boolean;
  nombre: string;
  /** Color del avatar (índice de `AVATARES`). */
  avatar: number;
  experiencia: "" | "nueva" | "ocasional" | "habitual" | "experta";
  forma: "" | "baja" | "media" | "buena" | "muy_buena";
  nivel: "" | Nivel;
  transporte: "" | Transporte;
  zonas: string[];
  tipos: string[];
  objetivos: string[];
  /** El Tío Pepe suelta sus comentarios al oír cada respuesta. */
  comentarios: boolean;
  unidades: "km" | "mi";
  menosTransparencia: boolean;
  menosMovimiento: boolean;
}

export const SIN_PREFERENCIAS: Preferencias = {
  completado: false, nombre: "", avatar: 0, experiencia: "", forma: "", nivel: "", transporte: "",
  zonas: [], tipos: [], objetivos: [], comentarios: true, unidades: "km", menosTransparencia: false, menosMovimiento: false,
};

export const EXPERIENCIAS = [["nueva", "Estoy empezando"], ["ocasional", "Salgo de vez en cuando"], ["habitual", "Salgo a menudo"], ["experta", "Con muchas cumbres"]] as const;
export const FORMAS = [["baja", "Me canso pronto"], ["media", "Aguanto bien"], ["buena", "Buena forma"], ["muy_buena", "Muy en forma"]] as const;
export const RITMOS = [["tranquilo", "Tranquilo", "3–10 km, hasta 400 m de subida"], ["normal", "Normal", "8–16 km, hasta 800 m"], ["fuerte", "Fuerte", "12–28 km, hasta 1600 m"]] as const;
export const TIPOS = ["Circulares", "Ida y vuelta", "De varios días", "Con vistas", "Con agua", "Pueblos con encanto"] as const;
export const OBJETIVOS = ["Desconectar", "Ponerme en forma", "Subir cumbres", "Descubrir sierras", "Ir con gente", "Hacer fotos"] as const;
export const AVATARES = ["#006241", "#10261e", "#8a6d2f", "#4a5aa8"] as const;

const vale = <T extends string>(valor: T, admitidos: readonly string[], otro: T) => admitidos.includes(valor) ? valor : otro;

export function usePreferencias() {
  const [guardadas, escribir, listo] = useLocal(CLAVE_PREFERENCIAS, SIN_PREFERENCIAS);
  const fijar = useCallback((siguiente: Preferencias | ((actual: Preferencias) => Preferencias)) => {
    escribir(siguiente);
    anotar("perfil");
  }, [escribir]);
  const preferencias = useMemo((): Preferencias => ({
    ...guardadas,
    nivel: vale(guardadas.nivel, RITMOS.map(([v]) => v), ""),
    transporte: vale(guardadas.transporte, ["coche", "transporte_publico"], ""),
    unidades: vale(guardadas.unidades, ["km", "mi"], "km"),
  }), [guardadas]);
  return { preferencias, fijar, listo, guardar: (cambios: Partial<Preferencias>) => fijar((a) => ({ ...a, ...cambios })) };
}
