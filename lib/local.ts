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

export function guardarLocal(clave: string, valor: unknown, persistente = false) {
  const texto = JSON.stringify(valor);
  try {
    window.localStorage.setItem(clave, texto);
    memoria.delete(clave);
  } catch (error) {
    if (persistente) throw error;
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

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Lo guardado solo vale si tiene la misma forma que el valor inicial. */
export function interpretar<T>(texto: string | null, inicial: T): T {
  if (texto === null) return inicial;
  try {
    const dato = JSON.parse(texto) as unknown;
    if (Array.isArray(inicial)) return Array.isArray(dato) ? dato.filter((x) => x !== null && x !== undefined) as T : inicial;
    if (esObjeto(inicial)) {
      if (!esObjeto(dato)) return inicial;
      const limpio: Record<string, unknown> = { ...inicial };
      for (const [clave, base] of Object.entries(inicial)) {
        const valor = dato[clave];
        // Las listas de los objetos iniciales son de textos.
        if (Array.isArray(base)) { if (Array.isArray(valor)) limpio[clave] = valor.filter((x) => typeof x === "string"); }
        else if (typeof valor === typeof base) limpio[clave] = valor;
      }
      // Un inicial vacío admite cualquier clave (diccionarios).
      return (Object.keys(inicial).length ? limpio : dato) as T;
    }
    return typeof dato === typeof inicial ? (dato as T) : inicial;
  } catch {
    return inicial;
  }
}

/** `inicial` debe ser una constante estable (definida fuera del componente). `listo` es false en el servidor. */
export function useLocal<T>(clave: string, inicial: T, persistente = false) {
  const texto = useSyncExternalStore(suscribir, () => leer(clave), () => undefined);
  const listo = texto !== undefined;
  const valor = useMemo(() => interpretar(texto ?? null, inicial), [texto, inicial]);
  const fijar = useCallback((siguiente: T | ((actual: T) => T)) => {
    const actual = interpretar(leer(clave), inicial);
    guardarLocal(clave, typeof siguiente === "function" ? (siguiente as (a: T) => T)(actual) : siguiente, persistente);
  }, [clave, inicial, persistente]);
  return [valor, fijar, listo] as const;
}
