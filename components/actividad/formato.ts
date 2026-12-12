import type { Unidades } from "@/lib/unidades";

export const numero = (valor: number, decimales = 0) =>
  valor.toLocaleString("es-ES", { maximumFractionDigits: decimales });
export const enUnidades = (km: number, unidad: Unidades) => unidad === "mi" ? km * 0.621371 : km;

export function reloj(segundos: number) {
  const total = Math.round(segundos);
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((valor) => String(valor).padStart(2, "0")).join(":");
}

export function duracion(minutos: number) {
  const total = Math.round(minutos);
  return total >= 60 ? `${Math.floor(total / 60)} h ${total % 60} min` : `${total} min`;
}

export function ritmo(km: number, minutos: number, unidad: Unidades) {
  if (km <= 0 || minutos <= 0) return "—";
  const segundos = Math.round(minutos * 60 / enUnidades(km, unidad));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")} /${unidad}`;
}
