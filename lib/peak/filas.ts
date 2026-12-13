/** Paso entre lo que guarda el navegador y las filas de la base de datos. */
import type { Hecha } from "../hechas";
import { SIN_PREFERENCIAS, type Preferencias } from "../preferencias";

const uno = <T extends string>(valor: unknown, admitidos: readonly T[]): T | "" => admitidos.includes(valor as T) ? valor as T : "";
const lista = (valor: unknown) => Array.isArray(valor) ? valor.filter((x): x is string => typeof x === "string") : [];

const EXPERIENCIA = ["nueva", "ocasional", "habitual", "experta"] as const;
const FORMA = ["baja", "media", "buena", "muy_buena"] as const;
const NIVEL = ["tranquilo", "normal", "fuerte"] as const;
const TRANSPORTE = ["coche", "transporte_publico"] as const;

/** La base de datos rechaza valores fuera de su lista, así que aquí se filtran. */
export function aFila(p: Preferencias) {
  return {
    nombre: p.nombre.slice(0, 40),
    avatar: Number.isInteger(p.avatar) && p.avatar >= 0 && p.avatar <= 20 ? p.avatar : 0,
    experiencia: uno(p.experiencia, EXPERIENCIA), forma: uno(p.forma, FORMA), nivel: uno(p.nivel, NIVEL), transporte: uno(p.transporte, TRANSPORTE),
    zonas: p.zonas, tipos: p.tipos, objetivos: p.objetivos,
    comentarios: p.comentarios, unidades: p.unidades === "mi" ? "mi" : "km",
    menos_transparencia: p.menosTransparencia, menos_movimiento: p.menosMovimiento, completado: p.completado,
  };
}

export function aPreferencias(f: Record<string, unknown>): Preferencias {
  return {
    ...SIN_PREFERENCIAS,
    nombre: typeof f.nombre === "string" ? f.nombre : "",
    avatar: Number(f.avatar) || 0,
    experiencia: uno(f.experiencia, EXPERIENCIA), forma: uno(f.forma, FORMA), nivel: uno(f.nivel, NIVEL), transporte: uno(f.transporte, TRANSPORTE),
    zonas: lista(f.zonas), tipos: lista(f.tipos), objetivos: lista(f.objetivos),
    comentarios: f.comentarios !== false, unidades: f.unidades === "mi" ? "mi" : "km",
    menosTransparencia: f.menos_transparencia === true, menosMovimiento: f.menos_movimiento === true, completado: f.completado === true,
  };
}

export function filaHecha(h: Hecha) {
  return {
    id: h.id, route_id: h.ruta.slice(0, 60), fecha: h.fecha, nombre: (h.nombre || "Ruta").slice(0, 200), zona: h.zona,
    km: Math.min(9999, Math.max(0, Math.round(h.km * 100) / 100)), desnivel_m: Math.max(0, Math.round(h.desnivelM)),
  };
}

export function aHecha(f: Record<string, unknown>): Hecha {
  return { id: String(f.id), ruta: String(f.route_id), fecha: String(f.fecha), nombre: String(f.nombre), zona: String(f.zona ?? ""), km: Number(f.km) || 0, desnivelM: Number(f.desnivel_m) || 0 };
}
