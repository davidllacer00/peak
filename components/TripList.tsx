"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createTrip, createTripFromAgent, db, OutsideRegionError, type Transport, type Trip } from "@/lib/peak/trips";
import { AccountShell } from "./AccountShell";
import { AgentPanel } from "./AgentPanel";
import { field } from "./AuthForm";

export const formatDates = (t: Pick<Trip, "start_date" | "end_date">) => {
  const fmt = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  if (!t.start_date) return "Sin fecha todavía";
  return t.end_date && t.end_date !== t.start_date ? `${fmt(t.start_date)} – ${fmt(t.end_date)}` : fmt(t.start_date);
};

function Trips() {
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState("");

  const load = useCallback(() => {
    db().from("trips").select("*").order("created_at", { ascending: false }).then(({ data, error: e }) => {
      if (e) setError("No he podido traer tus viajes. Recarga la página.");
      else setTrips(data as Trip[]);
    });
  }, []);
  useEffect(() => load(), [load]);

  const [tools] = useState(() => ({
    crear_viaje: async (params: Record<string, unknown>) => {
      const result = await createTripFromAgent(params);
      load();
      return result;
    },
  }));

  async function submit(form: FormData) {
    setBusy(true);
    setError("");
    try {
      const id = await createTrip({
        destination: String(form.get("destination")),
        start: String(form.get("start")) || null,
        end: String(form.get("end")) || null,
        transport: String(form.get("transport")) as Transport,
        liters: Number(form.get("liters")),
      });
      router.push(`/cuenta/viaje?id=${id}`);
    } catch (e) {
      setError(e instanceof OutsideRegionError ? e.message : "No he podido guardar el viaje. Revisa las fechas y la conexión.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="mis-viajes">
        <h2 id="mis-viajes" className="mb-4 text-3xl">Mis viajes</h2>
        {trips === null && !error && <p>Buscando tus viajes…</p>}
        {trips?.length === 0 && <p className="ticket p-5">Aún no tienes viajes. Cuéntale a Tío Pepe a dónde vas.</p>}
        <ul className="space-y-4">
          {trips?.map((t) => (
            <li key={t.id}>
              <Link href={`/cuenta/viaje?id=${t.id}`} className="ticket block p-4 hover:bg-mint">
                <span className="block text-2xl font-extrabold tracking-tight text-brand [overflow-wrap:anywhere]">{t.destination}</span>
                <span className="text-sm">{formatDates(t)} · {t.transport === "coche" ? "En coche" : "En transporte público"} · {t.backpack_liters} L</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="nuevo" className="space-y-6">
        <form className="ticket p-5" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <h2 id="nuevo" className="text-2xl">¿A dónde te vas?</h2>
          <p className="mt-1 text-sm text-ink-soft">De momento, solo por la Comunitat Valenciana.</p>
          <label className="mt-4 block font-bold">Destino
            <input className={field} name="destination" placeholder="Morella" maxLength={80} required pattern=".*\S.*" />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block font-bold">Ida
              <input className={field} type="date" name="start" value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label className="block font-bold">Vuelta
              <input className={field} type="date" name="end" min={start} />
            </label>
            <label className="block font-bold">Cómo vas
              <select className={field} name="transport">
                <option value="coche">En coche</option>
                <option value="transporte_publico">Transporte público</option>
              </select>
            </label>
            <label className="block font-bold">Mochila (litros)
              <input className={field} type="number" name="liters" min={5} max={100} defaultValue={20} required />
            </label>
          </div>
          {error && <p role="alert" className="mt-3 font-bold text-danger">{error}</p>}
          <button type="submit" className="btn btn-primary mt-5" disabled={busy}>{busy ? "Preparando…" : "Guardar viaje"}</button>
        </form>
        <AgentPanel clientTools={tools} />
        <p className="text-sm text-ink-soft">Lo que digas o escribas a Tío Pepe se envía a ElevenLabs. No compartas datos personales.</p>
      </section>
    </div>
  );
}

export function TripList() {
  return <AccountShell>{() => <Trips />}</AccountShell>;
}
