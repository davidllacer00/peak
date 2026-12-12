import { supabase } from "./supabase";
import { getForecast, OUTSIDE_MESSAGE, packingList, type Day } from "./weather";

export type Transport = "coche" | "transporte_publico";
export type ItemKind = "ruta" | "maleta" | "nota";

export interface Trip {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  transport: Transport;
  backpack_liters: number;
}

export interface TripItem {
  id: string;
  kind: ItemKind;
  title: string;
  done: boolean;
}

export interface NewTrip {
  destination: string;
  start: string | null;
  end: string | null;
  transport: Transport;
  liters: number;
}

export class OutsideRegionError extends Error {}

export function db() {
  if (!supabase) throw new Error("Faltan las variables de Supabase");
  return supabase;
}

/** Los días del pronóstico que caen dentro del viaje (todos los disponibles si no hay fechas). */
export function tripDays(days: Day[], start: string | null, end: string | null): Day[] {
  if (!start) return days.slice(0, 7);
  return days.filter((d) => d.date >= start && d.date <= (end ?? start));
}

/** Crea el viaje y deja la maleta preparada. Devuelve el id. */
export async function createTrip(input: NewTrip): Promise<string> {
  // undefined = el buscador no responde (se guarda igual); null = el destino no está en la Comunitat.
  const forecast = await getForecast(input.destination).catch(() => undefined);
  if (forecast === null) throw new OutsideRegionError(OUTSIDE_MESSAGE);

  const { data, error } = await db()
    .from("trips")
    .insert({
      destination: input.destination.trim(),
      start_date: input.start,
      end_date: input.end,
      transport: input.transport,
      backpack_liters: input.liters,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;

  // Si el tiempo no responde, la maleta se crea igualmente con lo básico.
  const days = forecast ? tripDays(forecast.days, input.start, input.end) : [];
  const items = packingList({ transport: input.transport, liters: input.liters, days })
    .map((title) => ({ trip_id: data.id, kind: "maleta" as const, title }));
  const { error: itemsError } = await db().from("trip_items").insert(items);
  if (itemsError) throw itemsError;
  return data.id;
}

/** Herramienta que puede llamar el agente de voz cuando le cuentas un viaje. */
export async function createTripFromAgent(params: Record<string, unknown>): Promise<string> {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const date = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? text(v) : null);
  const destination = text(params.destino).slice(0, 80);
  if (!destination) return "Falta el destino.";
  const start = date(params.fecha_inicio);
  const end = date(params.fecha_fin);
  const liters = Math.round(Number(params.litros));
  try {
    await createTrip({
    destination,
    start,
    end: start && end && end >= start ? end : null,
    transport: text(params.transporte) === "transporte_publico" ? "transporte_publico" : "coche",
    liters: liters >= 5 && liters <= 100 ? liters : 20,
    });
  } catch (e) {
    if (e instanceof OutsideRegionError) return e.message;
    throw e;
  }
  return `Viaje a ${destination} guardado en Mis viajes.`;
}
