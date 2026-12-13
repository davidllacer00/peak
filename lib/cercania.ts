/** A cuántos km en línea recta queda cada ruta, para ordenar la lista. */
import { haversine } from "./geo";

type Punto = [number, number];
type Ruta = { id: string; province: string | null };

const km = (a: Punto, b: Punto) => haversine({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) / 1000;

/**
 * Con salida medida, hasta la salida. Sin medir, hasta el centro de las salidas de su zona (solo sirve para
 * ordenar: no se enseña como distancia). Sin ninguna de las dos, al final.
 */
export function kmHastaRuta(aqui: Punto, inicios: Record<string, Punto>, medidas: readonly { id: string; zona: string }[]) {
  const porZona = new Map<string, Punto[]>();
  for (const { id, zona } of medidas) if (inicios[id]) porZona.set(zona, [...porZona.get(zona) ?? [], inicios[id]]);
  const centro = new Map<string, Punto>([...porZona].map(([zona, p]) =>
    [zona, [p.reduce((t, x) => t + x[0], 0) / p.length, p.reduce((t, x) => t + x[1], 0) / p.length]]));
  return (ruta: Ruta) => {
    const punto = inicios[ruta.id] ?? centro.get(ruta.province ?? "");
    return punto ? km(aqui, punto) : Infinity;
  };
}
