/** Tiempo real de Open-Meteo (gratis solo para uso no comercial), traducido a consejos. */

/** Identificador de la Comunitat Valenciana en el buscador de Open-Meteo. */
const VALENCIA_REGION_ID = 2593113;
export const OUTSIDE_MESSAGE = "Tío Pepe solo conoce la Comunitat Valenciana. Prueba con un pueblo o ciudad de allí (p. ej. Morella).";

export interface Day {
  date: string;
  min: number;
  max: number;
  rain: number;
  wind: number;
  uv: number;
  sunset: string;
  /** Primera hora (0-23) entre las 7 y las 20 en la que la lluvia se vuelve probable. */
  rainFrom: number | null;
}

export interface Forecast {
  place: string;
  days: Day[];
}

type Raw = {
  daily: Record<string, (number | string | null)[]> & { time: string[] };
  hourly: { time: string[]; precipitation_probability: (number | null)[] };
};

export async function getForecast(destination: string, signal?: AbortSignal): Promise<Forecast | null> {
  const geo = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(destination)}&count=10&language=es&countryCode=ES&format=json`,
    { signal },
  );
  if (!geo.ok) throw new Error("geocoding");
  const found = ((await geo.json()) as { results?: { name: string; admin1?: string; admin1_id?: number; country?: string; latitude: number; longitude: number }[] }).results?.find((r) => r.admin1_id === VALENCIA_REGION_ID);
  if (!found) return null;

  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${found.latitude}&longitude=${found.longitude}` +
      "&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunset" +
      "&hourly=precipitation_probability&timezone=auto&forecast_days=16",
    { signal },
  );
  if (!res.ok) throw new Error("forecast");
  const { daily, hourly } = (await res.json()) as Raw;
  const num = (key: string, i: number) => Number(daily[key]?.[i] ?? 0);

  return {
    place: [found.name, found.admin1, found.country].filter(Boolean).join(", "),
    days: daily.time.map((date, i) => {
      const hour = hourly.time.findIndex((t, j) => {
        const h = Number(t.slice(11, 13));
        return t.startsWith(date) && h >= 7 && h <= 20 && (hourly.precipitation_probability[j] ?? 0) >= 50;
      });
      return {
        date,
        min: Math.round(num("temperature_2m_min", i)),
        max: Math.round(num("temperature_2m_max", i)),
        rain: num("precipitation_probability_max", i),
        wind: num("wind_speed_10m_max", i),
        uv: num("uv_index_max", i),
        sunset: String(daily.sunset?.[i] ?? "").slice(11, 16),
        rainFrom: hour === -1 ? null : Number(hourly.time[hour]!.slice(11, 13)),
      };
    }),
  };
}

/** Nunca porcentajes: consejo y porqué. */
export function advise(d: Day): string {
  const tips: string[] = [];
  if (d.rainFrom !== null) {
    tips.push(d.rainFrom <= 9
      ? "Pinta lluvia desde temprano: si puedes, cambia de día y no te la juegues con la piedra mojada."
      : `Hacia las ${d.rainFrom} se pone feo: sal pronto y chubasquero a la mochila, que bajar calado es un resfriado seguro.`);
  } else if (d.rain >= 30) tips.push("Puede caer alguna gota: chubasquero al fondo de la mochila, que no estorba.");
  if (d.max >= 28) tips.push("Aprieta el calor: madruga y lleva agua de sobra.");
  if (d.min <= 5) tips.push("Arranca con frío: capas, gorro y guantes, que parado se nota el doble.");
  if (d.wind >= 35) tips.push("Va a soplar: cortavientos y ojo en crestas.");
  if (d.uv >= 6) tips.push("El sol pega: crema antes de salir, no cuando ya escueza.");
  if (tips.length === 0) tips.push("Buen día para andar. Aun así, agua y algo de comer, como siempre.");
  if (d.sunset) tips.push(`Anochece a las ${d.sunset}: calcula la vuelta con margen.`);
  return tips.join(" ");
}

export interface PackingInput {
  transport: "coche" | "transporte_publico";
  liters: number;
  days: Day[];
}

export function packingList({ transport, liters, days }: PackingInput): string[] {
  const list = ["Calzado con buena suela", "Agua", "Comida y algo de picar", "Móvil cargado", "Botiquín pequeño"];
  if (days.some((d) => d.rain >= 30)) list.push("Chubasquero");
  if (days.some((d) => d.min <= 10 || d.wind >= 25)) list.push("Cortavientos o forro");
  if (days.some((d) => d.min <= 5)) list.push("Gorro y guantes");
  if (days.some((d) => d.uv >= 3) || days.length === 0) list.push("Crema solar", "Gorra");
  list.push(transport === "coche" ? "Muda seca para dejar en el coche" : "Muda seca en la mochila y horarios de vuelta apuntados");
  if (liters >= 25) list.push("Frontal", "Batería externa");
  return list;
}
