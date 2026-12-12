import type { DayForecast } from "./open-meteo";

/**
 * Convierte la previsión horaria de Open-Meteo en un resumen orientado a decisión
 * para una franja concreta (hora de inicio + duración). Funciones puras: sin red.
 *
 * Umbrales (documentados en docs/api.md). Son criterios de producto, ajustables.
 */
export const UMBRALES = {
  lluviaHoraProbPct: 40, // una hora cuenta como "lluviosa" con prob ≥ 40 %...
  lluviaHoraMm: 0.3, // ...o si se esperan ≥ 0,3 mm
  riesgoLluviaProbPct: 50,
  riesgoLluviaMm: 1,
  vientoFuerteKmh: 30,
  rachasFuertesKmh: 50,
  calorSensacionC: 30,
  frioSensacionC: 5,
  uvAlto: 6,
  margenLuzMin: 60,
  /** Gradiente térmico estándar de la atmósfera: −0,65 °C cada 100 m. */
  gradienteTermicoCPor100m: 0.65,
} as const;

export interface WeatherHour {
  hora: string;
  temp_c: number | null;
  sensacion_c: number | null;
  precip_mm: number | null;
  prob_lluvia_pct: number | null;
  viento_kmh: number | null;
  rachas_kmh: number | null;
  uv: number | null;
  nubes_pct: number | null;
  cielo: string;
}

export interface WeatherSummary {
  franja: { inicio: string; fin: string; duracion_h: number; recortada_a_medianoche: boolean };
  horas: WeatherHour[];
  resumen: {
    cielo_dominante: string;
    lluvia: {
      prob_max_pct: number;
      mm_total: number;
      ventanas: { desde: string; hasta: string; prob_max_pct: number; mm: number }[];
    };
    viento: { max_kmh: number; rachas_max_kmh: number; hora_rachas_max: string | null; direccion_dominante: string | null };
    temperatura: {
      min_c: number;
      max_c: number;
      sensacion_min_c: number;
      sensacion_max_c: number;
      /** Estimación en el punto más alto de la ruta (gradiente estándar). Null si no aplica. */
      cumbre_min_estimada_c: number | null;
    };
    uv: { max: number; hora_max: string | null; nivel: string };
    luz: {
      amanecer: string;
      atardecer: string;
      horas_luz: number;
      fin_estimado: string;
      margen_atardecer_min: number;
      empieza_antes_de_amanecer: boolean;
    };
    banderas: {
      riesgo_lluvia: boolean;
      viento_fuerte: boolean;
      calor: boolean;
      frio: boolean;
      poca_luz: boolean;
      uv_alto: boolean;
    };
    /** Frases cortas y factuales para que el agente razone (no son consejos de equipo). */
    avisos: string[];
  };
}

const WMO: Record<number, string> = {
  0: "despejado",
  1: "casi despejado",
  2: "nubes y claros",
  3: "cubierto",
  45: "niebla",
  48: "niebla con escarcha",
  51: "llovizna débil",
  53: "llovizna",
  55: "llovizna intensa",
  56: "llovizna helada",
  57: "llovizna helada intensa",
  61: "lluvia débil",
  63: "lluvia",
  65: "lluvia fuerte",
  66: "lluvia helada",
  67: "lluvia helada fuerte",
  71: "nieve débil",
  73: "nieve",
  75: "nieve fuerte",
  77: "granos de nieve",
  80: "chubascos débiles",
  81: "chubascos",
  82: "chubascos fuertes",
  85: "chubascos de nieve",
  86: "chubascos de nieve fuertes",
  95: "tormenta",
  96: "tormenta con granizo",
  99: "tormenta con granizo fuerte",
};
export const describeWeatherCode = (code: number | null): string =>
  code === null ? "sin dato" : (WMO[code] ?? `código ${code}`);

const COMPASS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;
const compass = (deg: number): string => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8] as string;

const uvLevel = (uv: number): string =>
  uv < 3 ? "bajo" : uv < 6 ? "moderado" : uv < 8 ? "alto" : uv < 11 ? "muy alto" : "extremo";

/** "HH:MM" → minutos desde medianoche. */
export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
const fmt = (min: number): string => {
  const m = Math.max(0, Math.min(24 * 60, Math.round(min)));
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const timeOf = (iso: string): string => iso.slice(11, 16);
const r1 = (n: number) => Math.round(n * 10) / 10;
const nums = (arr: (number | null)[]): number[] => arr.filter((v): v is number => v !== null && Number.isFinite(v));
const maxOr = (arr: (number | null)[], d = 0) => (nums(arr).length ? Math.max(...nums(arr)) : d);
const minOr = (arr: (number | null)[], d = 0) => (nums(arr).length ? Math.min(...nums(arr)) : d);

export interface SummaryInput {
  forecast: DayForecast;
  horaInicio: string;
  duracionH: number;
  /** Altitud máxima de la ruta (m), para estimar el frío en lo alto. */
  altitudMaxM?: number | null;
}

export function summarizeWeather({ forecast, horaInicio, duracionH, altitudMaxM }: SummaryInput): WeatherSummary {
  const startMin = toMinutes(horaInicio);
  const rawEnd = startMin + duracionH * 60;
  const endMin = Math.min(rawEnd, 24 * 60);
  const h = forecast.hourly;

  const idx = h.time
    .map((t, i) => ({ i, hourStart: toMinutes(timeOf(t)) }))
    .filter(({ hourStart }) => hourStart + 60 > startMin && hourStart < endMin)
    .map(({ i }) => i);

  const pick = (arr: (number | null)[]) => idx.map((i) => arr[i] ?? null);
  const horas: WeatherHour[] = idx.map((i) => ({
    hora: timeOf(h.time[i] as string),
    temp_c: h.temperature_2m[i] ?? null,
    sensacion_c: h.apparent_temperature[i] ?? null,
    precip_mm: h.precipitation[i] ?? null,
    prob_lluvia_pct: h.precipitation_probability[i] ?? null,
    viento_kmh: h.wind_speed_10m[i] ?? null,
    rachas_kmh: h.wind_gusts_10m[i] ?? null,
    uv: h.uv_index[i] ?? null,
    nubes_pct: h.cloud_cover[i] ?? null,
    cielo: describeWeatherCode(h.weather_code[i] ?? null),
  }));

  // Ventanas de lluvia: horas consecutivas que superan el umbral.
  const ventanas: WeatherSummary["resumen"]["lluvia"]["ventanas"] = [];
  for (const hr of horas) {
    const wet =
      (hr.prob_lluvia_pct ?? 0) >= UMBRALES.lluviaHoraProbPct || (hr.precip_mm ?? 0) >= UMBRALES.lluviaHoraMm;
    const last = ventanas[ventanas.length - 1];
    const hEnd = fmt(toMinutes(hr.hora) + 60);
    if (wet && last && last.hasta === hr.hora) {
      last.hasta = hEnd;
      last.prob_max_pct = Math.max(last.prob_max_pct, hr.prob_lluvia_pct ?? 0);
      last.mm = r1(last.mm + (hr.precip_mm ?? 0));
    } else if (wet) {
      ventanas.push({ desde: hr.hora, hasta: hEnd, prob_max_pct: hr.prob_lluvia_pct ?? 0, mm: r1(hr.precip_mm ?? 0) });
    }
  }

  const gusts = pick(h.wind_gusts_10m);
  const gustMax = maxOr(gusts);
  const gustIdx = gusts.findIndex((g) => g === gustMax);
  const uvs = pick(h.uv_index);
  const uvMax = maxOr(uvs);
  const uvIdx = uvs.findIndex((u) => u === uvMax);
  const dirs = nums(pick(h.wind_direction_10m));
  // Dirección media vectorial.
  const dirDom =
    dirs.length > 0
      ? compass(
          (Math.atan2(
            dirs.reduce((s, d) => s + Math.sin((d * Math.PI) / 180), 0),
            dirs.reduce((s, d) => s + Math.cos((d * Math.PI) / 180), 0),
          ) *
            180) /
            Math.PI,
        )
      : null;

  const codes = nums(pick(h.weather_code));
  const freq = new Map<number, number>();
  codes.forEach((c) => freq.set(c, (freq.get(c) ?? 0) + 1));
  const domCode = [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null;

  const temps = pick(h.temperature_2m);
  const apps = pick(h.apparent_temperature);
  const probMax = maxOr(pick(h.precipitation_probability));
  const mmTotal = r1(nums(pick(h.precipitation)).reduce((s, v) => s + v, 0));
  const windMax = maxOr(pick(h.wind_speed_10m));

  const sunrise = timeOf(forecast.daily.sunrise[0] ?? "T06:00");
  const sunset = timeOf(forecast.daily.sunset[0] ?? "T18:00");
  const margen = toMinutes(sunset) - rawEnd;
  const antesAmanecer = startMin < toMinutes(sunrise);

  const elevModelo = forecast.elevation ?? null;
  const cumbre =
    altitudMaxM != null && elevModelo != null && altitudMaxM > elevModelo + 100 && nums(apps).length
      ? r1(minOr(apps) - ((altitudMaxM - elevModelo) / 100) * UMBRALES.gradienteTermicoCPor100m)
      : null;

  const sensMin = minOr(apps);
  const sensMax = maxOr(apps);
  const banderas = {
    riesgo_lluvia: probMax >= UMBRALES.riesgoLluviaProbPct || mmTotal >= UMBRALES.riesgoLluviaMm,
    viento_fuerte: gustMax >= UMBRALES.rachasFuertesKmh || windMax >= UMBRALES.vientoFuerteKmh,
    calor: sensMax >= UMBRALES.calorSensacionC,
    frio: Math.min(sensMin, cumbre ?? Infinity) <= UMBRALES.frioSensacionC,
    poca_luz: margen < UMBRALES.margenLuzMin || antesAmanecer,
    uv_alto: uvMax >= UMBRALES.uvAlto,
  };

  const avisos: string[] = [];
  for (const v of ventanas) {
    avisos.push(`Lluvia probable de ${v.desde} a ${v.hasta} (hasta ${v.prob_max_pct} %, ~${v.mm} mm).`);
  }
  if (banderas.viento_fuerte)
    avisos.push(`Viento de hasta ${Math.round(windMax)} km/h con rachas de ${Math.round(gustMax)} km/h${gustIdx >= 0 && horas[gustIdx] ? ` hacia las ${horas[gustIdx].hora}` : ""}.`);
  if (banderas.calor) avisos.push(`Sensación térmica de hasta ${Math.round(sensMax)} °C.`);
  if (banderas.frio)
    avisos.push(
      cumbre !== null && cumbre < sensMin
        ? `Arriba (≈${altitudMaxM} m) la sensación puede bajar a unos ${Math.round(cumbre)} °C.`
        : `Sensación térmica mínima de ${Math.round(sensMin)} °C.`,
    );
  if (banderas.uv_alto) avisos.push(`Índice UV ${r1(uvMax)} (${uvLevel(uvMax)}).`);
  if (antesAmanecer) avisos.push(`Se empieza antes de amanecer (${sunrise}).`);
  if (margen < UMBRALES.margenLuzMin)
    avisos.push(
      margen < 0
        ? `Se terminaría ${Math.abs(Math.round(margen))} min después del atardecer (${sunset}).`
        : `Solo quedan ${Math.round(margen)} min de margen hasta el atardecer (${sunset}).`,
    );
  if (rawEnd > 24 * 60) avisos.push("La franja pasa de medianoche; solo se analiza hasta las 24:00.");

  return {
    franja: { inicio: fmt(startMin), fin: fmt(rawEnd), duracion_h: r1(duracionH), recortada_a_medianoche: rawEnd > 24 * 60 },
    horas,
    resumen: {
      cielo_dominante: describeWeatherCode(domCode),
      lluvia: { prob_max_pct: probMax, mm_total: mmTotal, ventanas },
      viento: {
        max_kmh: r1(windMax),
        rachas_max_kmh: r1(gustMax),
        hora_rachas_max: gustIdx >= 0 ? (horas[gustIdx]?.hora ?? null) : null,
        direccion_dominante: dirDom,
      },
      temperatura: {
        min_c: r1(minOr(temps)),
        max_c: r1(maxOr(temps)),
        sensacion_min_c: r1(sensMin),
        sensacion_max_c: r1(sensMax),
        cumbre_min_estimada_c: cumbre,
      },
      uv: { max: r1(uvMax), hora_max: uvIdx >= 0 ? (horas[uvIdx]?.hora ?? null) : null, nivel: uvLevel(uvMax) },
      luz: {
        amanecer: sunrise,
        atardecer: sunset,
        horas_luz: r1((forecast.daily.daylight_duration[0] ?? 0) / 3600),
        fin_estimado: fmt(rawEnd),
        margen_atardecer_min: Math.round(margen),
        empieza_antes_de_amanecer: antesAmanecer,
      },
      banderas,
      avisos,
    },
  };
}
