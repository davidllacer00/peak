/**
 * Cambios de este navegador que aún no han llegado a la cuenta. Quien guarda algo lo anota aquí;
 * lib/peak/cuenta.ts los envía cuando hay sesión. Sin cuenta previa en este navegador no se anota nada:
 * al entrar por primera vez se sube todo lo guardado.
 */
export const CLAVE_CUENTA = "peak:cuenta";
export const CLAVE_PENDIENTES = "peak:pendientes";
export const AVISO_PENDIENTE = "peak:pendiente";

/** "perfil", "fav:<ruta>" o "hecha:<id>". El valor dice si se guarda (true) o se quita (false). */
export type Pendientes = Record<string, boolean>;

export function leerPendientes(): Pendientes {
  try {
    const dato = JSON.parse(window.localStorage.getItem(CLAVE_PENDIENTES) ?? "{}") as unknown;
    return typeof dato === "object" && dato !== null && !Array.isArray(dato) ? dato as Pendientes : {};
  } catch {
    return {};
  }
}

export function anotar(clave: string, poner = true) {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(CLAVE_CUENTA)) window.localStorage.setItem(CLAVE_PENDIENTES, JSON.stringify({ ...leerPendientes(), [clave]: poner }));
  } catch {
    // Sin almacenamiento no hay cola: el cambio queda solo en esta visita.
  }
  window.dispatchEvent(new Event(AVISO_PENDIENTE));
}
