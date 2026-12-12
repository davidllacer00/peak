/** Ritmos que entiende PEAK: horquilla de distancia y desnivel máximo. */
export const NIVELES = {
  tranquilo: { minKm: 3, maxKm: 10, maxDesnivel: 400 },
  normal: { minKm: 8, maxKm: 16, maxDesnivel: 800 },
  fuerte: { minKm: 12, maxKm: 28, maxDesnivel: 1600 },
} as const;
export type Nivel = keyof typeof NIVELES;
