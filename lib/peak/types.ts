export const DIFFICULTIES = ["facil", "moderada", "dificil", "muy_dificil"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: "Fácil",
  moderada: "Moderada",
  dificil: "Difícil",
  muy_dificil: "Muy difícil",
};

/** Lo que usa la web de cada ruta de GET /api/routes. */
export interface RouteSummary {
  id: string;
  name: string;
  km: number;
  /** Desnivel positivo en metros. */
  elevationGain: number | null;
  difficulty: Difficulty | null;
  province: string | null;
  /** Sendero de varios días (un GR o más de 30 km). */
  multiDay?: boolean;
}

/** Lo que usa la web de GET /api/route?id=...&incluir=track */
export interface RouteDetail extends RouteSummary {
  /** Tramos del recorrido; cada uno, puntos [latitud, longitud] en orden. */
  track: [number, number][][];
  tips: string[];
  durationMin?: number;
  maxElevation?: number;
  circular?: boolean;
  verified?: boolean;
  attribution?: string;
}
