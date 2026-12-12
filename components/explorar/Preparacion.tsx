"use client";

import { useRef, useState } from "react";
import type { Pieza, Veredicto } from "@/lib/asesor";
import { usePreferencias } from "@/lib/preferencias";
import type { WeatherSummary } from "@/lib/weather-summary";
import { field } from "../AuthForm";

interface Datos { veredicto: Veredicto; motivos: string[]; tiempo: WeatherSummary["resumen"]; fin: string; equipo: Pieza[]; }
const TITULOS: Record<Veredicto, string> = { ve: "Ve: pinta buen día", cuidado: "Puedes ir, pero con cuidado", no_vayas: "Yo ese día no iría" };
const num = (n: number) => Math.round(n).toLocaleString("es-ES");
/** Hoy (o dentro de `mas` días) como lo quiere un campo de fecha. La previsión llega a 16 días contando hoy. */
const dia = (mas = 0) => { const d = new Date(); d.setDate(d.getDate() + mas); return d.toLocaleDateString("en-CA"); };

/** Tiempo y equipo para el día que elijas (Open-Meteo y las reglas de PEAK). */
export function Preparacion({ id, fechaInicial = "", horaInicial = "09:00", transporte }: { id: string; fechaInicial?: string; horaInicial?: string; transporte?: "coche" | "transporte_publico" }) {
  const { preferencias } = usePreferencias();
  const [fecha, setFecha] = useState(() => fechaInicial || dia());
  const [hora, setHora] = useState(horaInicial);
  const [resultado, setResultado] = useState<{ consulta: string; datos: Datos }>();
  const [estado, setEstado] = useState("");
  const turno = useRef(0);
  const modo = transporte || preferencias.transporte || "coche";
  const consulta = new URLSearchParams({ id, fecha: fecha || dia(), hora, transporte: modo }).toString();
  // Un resultado solo se enseña si sigue siendo el de lo que pone el formulario.
  const datos = resultado?.consulta === consulta ? resultado.datos : undefined;

  async function mirar() {
    setEstado("Mirando el tiempo…");
    setResultado(undefined);
    const mio = ++turno.current;
    // Sin cobertura, el navegador solo da mensajes en inglés: se cambian por el nuestro.
    const res = await fetch(`/api/preparar?${consulta}`).catch(() => undefined);
    const body = await res?.json().catch(() => undefined) as (Datos & { error?: { mensaje?: string } }) | undefined;
    if (mio !== turno.current) return;
    if (!res?.ok || !body?.tiempo) {
      setEstado(body?.error?.mensaje ?? "No he podido mirar el tiempo. Revisa la conexión.");
      return;
    }
    setResultado({ consulta, datos: body });
    setEstado("");
  }

  return <section className="ticket space-y-4 p-4 sm:p-5" aria-labelledby="preparacion">
    <h2 id="preparacion" className="text-2xl">Tiempo y qué llevar</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void mirar(); }}>
      <label className="font-bold">Día<input type="date" className={field} min={dia()} max={dia(15)} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <label className="font-bold">Hora de salida<input type="time" required className={field} value={hora} onChange={(e) => setHora(e.target.value)} /></label>
      <button type="submit" className="btn btn-primary">Preparar la salida</button>
    </form>
    <p role="status">{estado}</p>
    {datos && <div className="space-y-3">
      <p className="rounded-field bg-mint p-3 text-xl font-bold">{TITULOS[datos.veredicto]}</p>
      {datos.motivos.length > 0 && <ul className="list-disc space-y-1 pl-5">{datos.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
      <p className="first-letter:uppercase">{datos.tiempo.cielo_dominante}, de {num(datos.tiempo.temperatura.min_c)} a {num(datos.tiempo.temperatura.max_c)} °C, viento {num(datos.tiempo.viento.max_kmh)} km/h, lluvia {num(datos.tiempo.lluvia.prob_max_pct)} %. Acabarías hacia las {datos.fin}.</p>
      <ul className="grid gap-2 sm:grid-cols-2">{datos.equipo.map((p) => <li key={p.nombre} className="rounded-field border border-line bg-card/60 p-3"><strong className="block">{p.nombre}</strong><span className="text-sm text-ink-soft">{p.prioridad}. {p.frase}</span></li>)}</ul>
      <p className="text-sm text-ink-soft">Previsión de Open-Meteo. Antes de salir mira los avisos de AEMET.</p>
    </div>}
  </section>;
}
