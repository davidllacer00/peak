export type Unidades = "km" | "mi";

/** Distancia con su unidad, en formato español. */
export function distancia(km: number, unidades: Unidades): string {
  const valor = unidades === "mi" ? km * 0.621371 : km;
  return `${valor.toLocaleString("es-ES", { maximumFractionDigits: 1 })} ${unidades}`;
}
