"use client";

import { useSyncExternalStore } from "react";
import { anotar } from "../pendientes";

const clave = "peak:favoritas";
const evento = "peak:favoritas-cambio";
const vacias: readonly string[] = [];
let anterior: string | null = null;
let ids = vacias;
let sinAlmacenamiento: readonly string[] | undefined;

export function leerFavoritas(valor: string | null): readonly string[] {
  try {
    const datos: unknown = JSON.parse(valor ?? "[]");
    return Array.isArray(datos) ? [...new Set(datos.filter((id): id is string => typeof id === "string" && id.length > 0))] : [];
  } catch {
    return [];
  }
}

export function alternarFavorita(actuales: readonly string[], id: string): readonly string[] {
  return actuales.includes(id) ? actuales.filter((actual) => actual !== id) : [...actuales, id];
}

function snapshot() {
  if (sinAlmacenamiento) return sinAlmacenamiento;
  try {
    const valor = window.localStorage.getItem(clave);
    if (valor !== anterior) {
      anterior = valor;
      ids = leerFavoritas(valor);
    }
    return ids;
  } catch {
    return vacias;
  }
}

function subscribe(cambio: () => void) {
  window.addEventListener("storage", cambio);
  window.addEventListener(evento, cambio);
  return () => {
    window.removeEventListener("storage", cambio);
    window.removeEventListener(evento, cambio);
  };
}

export function useFavoritas() {
  return useSyncExternalStore(subscribe, snapshot, () => vacias);
}

function escribir(nuevas: readonly string[]) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(nuevas));
    sinAlmacenamiento = undefined;
  } catch {
    sinAlmacenamiento = nuevas;
  }
  window.dispatchEvent(new Event(evento));
}

export const favoritasGuardadas = () => snapshot();

/** Pone la lista que llega de la cuenta. */
export const reemplazarFavoritas = (nuevas: readonly string[]) => escribir(nuevas);

export function cambiarFavorita(id: string) {
  const nuevas = alternarFavorita(snapshot(), id);
  escribir(nuevas);
  anotar(`fav:${id}`, nuevas.includes(id));
}
