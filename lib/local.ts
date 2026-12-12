"use client";

/** Estado guardado en este navegador, compartido entre componentes. Si no hay almacenamiento, vive en memoria. */
import { useCallback, useMemo, useSyncExternalStore } from "react";

const evento = "peak:local";
const memoria = new Map<string, string>();

function leer(clave: string): string | null {
  if (memoria.has(clave)) return memoria.get(clave)!;
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

export function guardarLocal(clave: string, valor: unknown) {
  const texto = JSON.stringify(valor);
  try {
    window.localStorage.setItem(clave, texto);
    memoria.delete(clave);
  } catch {
    memoria.set(clave, texto);
  }
  window.dispatchEvent(new Event(evento));
}

/** Borra todo lo que empiece por `prefijo`. */
export function borrarLocal(prefijo: string) {
  for (const clave of [...memoria.keys()]) if (clave.startsWith(prefijo)) memoria.delete(clave);
  try {
    for (const clave of Object.keys(window.localStorage)) if (clave.startsWith(prefijo)) window.localStorage.removeItem(clave);
  } catch {
    // Sin almacenamiento no hay nada más que borrar.
  }
  window.dispatchEvent(new Event(evento));
}

function suscribir(avisar: () => void) {
  window.addEventListener(evento, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(evento, avisar);
    window.removeEventListener("storage", avisar);
  };
}

export function interpretar<T>(texto: string | null, inicial: T): T {
  if (texto === null) return inicial;
  try {
    const dato = JSON.parse(texto) as unknown;
    if (Array.isArray(inicial)) return Array.isArray(dato) ? (dato as T) : inicial;
    if (typeof inicial === "object" && inicial !== null) {
      return typeof dato === "object" && dato !== null && !Array.isArray(dato) ? { ...inicial, ...dato } as T : inicial;
    }
    return typeof dato === typeof inicial ? (dato as T) : inicial;
  } catch {
    return inicial;
  }
}

/** `inicial` debe ser una constante estable (definida fuera del componente). `listo` es false en el servidor. */
export function useLocal<T>(clave: string, inicial: T) {
  const texto = useSyncExternalStore(suscribir, () => leer(clave), () => undefined);
  const listo = texto !== undefined;
  const valor = useMemo(() => interpretar(texto ?? null, inicial), [texto, inicial]);
  const fijar = useCallback((siguiente: T | ((actual: T) => T)) => {
    const actual = interpretar(leer(clave), inicial);
    guardarLocal(clave, typeof siguiente === "function" ? (siguiente as (a: T) => T)(actual) : siguiente);
  }, [clave, inicial]);
  return [valor, fijar, listo] as const;
}
