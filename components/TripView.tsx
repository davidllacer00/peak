"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { db, tripDays, type ItemKind, type Trip, type TripItem } from "@/lib/peak/trips";
import { advise, getForecast, type Forecast } from "@/lib/peak/weather";
import { AccountShell } from "./AccountShell";
import { field } from "./AuthForm";
import { formatDates } from "./TripList";

const TABS = [
  { id: "ruta", label: "Rutas", add: "Añadir ruta", empty: "Apunta aquí las rutas que quieres hacer. Las propuestas automáticas llegarán cuando conectemos la base de rutas." },
  { id: "maleta", label: "Maleta", add: "Añadir a la maleta", empty: "La maleta está vacía." },
  { id: "tiempo", label: "Tiempo", add: "", empty: "" },
  { id: "nota", label: "Notas", add: "Añadir nota", empty: "Sin notas: el bar bueno, dónde aparcar, a quién avisar…" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Weather({ trip }: { trip: Trip }) {
  const [state, setState] = useState<Forecast | null | "loading" | "error">("loading");
  useEffect(() => {
    const controller = new AbortController();
    getForecast(trip.destination, controller.signal)
      .then(setState)
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [trip.destination]);

  if (state === "loading") return <p>Mirando el cielo…</p>;
  if (state === "error") return <p>No he podido consultar el tiempo. Prueba en un rato.</p>;
  if (state === null) return <p>No encuentro «{trip.destination}» en la Comunitat Valenciana. Prueba con el nombre de un pueblo o ciudad de allí.</p>;
  const days = tripDays(state.days, trip.start_date, trip.end_date);
  return (
    <>
      <p className="text-sm text-ink-soft">Previsión para {state.place}. En la montaña hará más fresco y viento que en el pueblo.</p>
      {days.length === 0 && <p className="mt-3">Esas fechas quedan fuera de la previsión (llega a unos 16 días). Vuelve más cerca del viaje.</p>}
      <ul className="mt-4 space-y-4">
        {days.map((d) => (
          <li key={d.date} className="ticket p-4">
            <p className="font-title text-xl capitalize">{new Date(`${d.date}T12:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="text-sm font-bold">De {d.min}° a {d.max}°</p>
            <p className="mt-2">{advise(d)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">Datos del tiempo: <a className="underline" href="https://open-meteo.com/">Open-Meteo</a></p>
    </>
  );
}

function Detail({ id }: { id: string }) {
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [items, setItems] = useState<TripItem[]>([]);
  const [tab, setTab] = useState<TabId>("ruta");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const fail = () => setError("No se ha guardado. Revisa la conexión y recarga.");

  useEffect(() => {
    void Promise.all([
      db().from("trips").select("*").eq("id", id).maybeSingle(),
      db().from("trip_items").select("id,kind,title,done").eq("trip_id", id).order("created_at"),
    ]).then(([t, i]) => {
      setTrip((t.data as Trip | null) ?? null);
      setItems((i.data as TripItem[] | null) ?? []);
    });
  }, [id]);

  if (trip === undefined) return <p>Abriendo el viaje…</p>;
  if (trip === null) return <p className="ticket p-5">No encuentro ese viaje. <Link className="underline" href="/cuenta">Volver a mis viajes</Link></p>;

  const current = TABS.find((t) => t.id === tab)!;
  const visible = items.filter((i) => i.kind === tab);

  async function add() {
    const title = draft.trim();
    if (!title) return;
    const { data, error: e } = await db().from("trip_items").insert({ trip_id: id, kind: tab as ItemKind, title }).select("id,kind,title,done").single();
    if (e) return fail();
    setItems((all) => [...all, data as TripItem]);
    setDraft("");
  }
  async function toggle(item: TripItem) {
    const { error: e } = await db().from("trip_items").update({ done: !item.done }).eq("id", item.id);
    if (e) return fail();
    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)));
  }
  async function remove(item: TripItem) {
    const { error: e } = await db().from("trip_items").delete().eq("id", item.id);
    if (e) return fail();
    setItems((all) => all.filter((i) => i.id !== item.id));
  }
  async function removeTrip() {
    if (!window.confirm(`¿Borrar el viaje a ${trip?.destination} y todas sus listas?`)) return;
    const { error: e } = await db().from("trips").delete().eq("id", id);
    if (e) return fail();
    router.push("/cuenta");
  }

  return (
    <>
      <Link className="underline" href="/cuenta">← Mis viajes</Link>
      <h2 className="mt-3 font-poster text-6xl uppercase text-tomato">{trip.destination}</h2>
      <p>{formatDates(trip)} · {trip.transport === "coche" ? "En coche" : "En transporte público"} · {trip.backpack_liters} L</p>

      <div role="group" aria-label="Secciones del viaje" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === tab} onClick={() => { setTab(t.id); setDraft(""); }}
            className={`min-h-11 cursor-pointer rounded-full border-2 border-ink px-5 font-bold ${t.id === tab ? "bg-mustard text-[#2b2118]" : "bg-card"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {error && <p role="alert" className="mb-3 font-bold text-tomato">{error}</p>}
        {tab === "tiempo" ? <Weather trip={trip} /> : (
          <>
            {visible.length === 0 && <p className="ticket p-4">{current.empty}</p>}
            <ul className="space-y-2">
              {visible.map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-card px-3">
                  <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input type="checkbox" className="size-5 shrink-0 accent-[#2f4a32]" checked={item.done} onChange={() => void toggle(item)} />
                    <span className={`break-words ${item.done ? "line-through opacity-70" : ""}`}>{item.title}</span>
                  </label>
                  <button type="button" className="min-h-11 cursor-pointer px-2 text-sm underline" aria-label={`Quitar ${item.title}`} onClick={() => void remove(item)}>Quitar</button>
                </li>
              ))}
            </ul>
            <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
              <label className="sr-only" htmlFor="nuevo-elemento">{current.add}</label>
              <input id="nuevo-elemento" className={`${field} !mt-0 min-w-0 flex-1`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={current.add} maxLength={200} />
              <button type="submit" className="btn bg-mustard text-[#2b2118]" disabled={!draft.trim()}>Añadir</button>
            </form>
          </>
        )}
      </div>
      <button type="button" className="mt-10 min-h-11 cursor-pointer text-sm underline" onClick={() => void removeTrip()}>Borrar este viaje</button>
    </>
  );
}

export function TripView() {
  const id = useSearchParams().get("id") ?? "";
  return <AccountShell>{() => <Detail key={id} id={id} />}</AccountShell>;
}
