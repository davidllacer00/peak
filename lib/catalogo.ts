/** Rutas medidas, sin perfil ni coordenadas de más: lo que necesitan las pantallas en el navegador. */
import medidas from "../data/medidas-rutas.json";
import type { RutaCatalogo } from "./para-ti";

export const CATALOGO: RutaCatalogo[] = medidas.map(({ id, nombre, zona, km, desnivelM, duracionMin, circular, altitudMaxM }) =>
  ({ id, nombre, zona, km, desnivelM, duracionMin, circular, altitudMaxM }));

export const INICIOS: Record<string, [number, number]> = Object.fromEntries(medidas.map((m) => [m.id, [m.inicio.lat, m.inicio.lon]]));
