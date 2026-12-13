"use client";

import { field } from "../AuthForm";
import { AVISO_APROXIMADO, dia, usePrevision, VEREDICTOS } from "../usePrevision";

const num = (n: number) => (Math.round(n) || 0).toLocaleString("es-ES");

interface Props {
  id: string; fechaInicial?: string; horaInicial?: string; transporte?: "coche" | "transporte_publico";
  /** En la ficha de ruta solo va un resumen: el día compartido, lo imprescindible y el paso al detalle. */
  resumen?: { prevision: ReturnType<typeof usePrevision>; imprescindibles: string[]; verDetalle: () => void };
}

/** Tiempo y equipo para el día que elijas (Open-Meteo y las reglas de PEAK). */
export function Preparacion({ id, fechaInicial, horaInicial, transporte, resumen }: Props) {
  const propia = usePrevision(id, fechaInicial, horaInicial, transporte);
  const { fecha, setFecha, hora, setHora, datos, estado, mirar } = resumen?.prevision ?? propia;

  return <section className="ticket space-y-4 p-4 sm:p-5" aria-labelledby="preparacion">
    <h2 id="preparacion" className="text-2xl">Tiempo y qué llevar</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void mirar(); }}>
      <label className="font-bold">Día<input type="date" className={field} min={dia()} max={dia(15)} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <label className="font-bold">Hora de salida<input type="time" required className={field} value={hora} onChange={(e) => setHora(e.target.value)} /></label>
      <button type="submit" className="btn btn-primary">Preparar la salida</button>
    </form>
    <p role="status">{estado}</p>
    {datos && <div className="space-y-3">
      <p className="rounded-field bg-mint p-3 text-xl font-bold">{VEREDICTOS[datos.veredicto]}</p>
      {!resumen && datos.motivos.length > 0 && <ul className="list-disc space-y-1 pl-5">{datos.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
      <p className="first-letter:uppercase">{datos.tiempo.cielo_dominante}, de {num(datos.tiempo.temperatura.min_c)} a {num(datos.tiempo.temperatura.max_c)} °C, viento {num(datos.tiempo.viento.max_kmh)} km/h, lluvia {num(datos.tiempo.lluvia.prob_max_pct)} %. {datos.fin === "24:00" ? "Saliendo a esa hora no terminas dentro del día." : `Acabarías hacia las ${datos.fin}.`}</p>
      {datos.aproximado && <p className="text-sm">{AVISO_APROXIMADO}</p>}
      {resumen ? <>
        <p><strong>No te dejes:</strong> {resumen.imprescindibles.join(", ")}.</p>
        <p className="text-sm text-ink-soft">Previsión de Open-Meteo. Antes de salir mira los avisos de AEMET.</p>
      </> : <>
        <ul className="grid gap-2 sm:grid-cols-2">{datos.equipo.map((p) => <li key={p.nombre} className="rounded-field border border-line bg-card/60 p-3"><strong className="block">{p.nombre}</strong><span className="text-sm text-ink-soft">{p.prioridad}. {p.frase}</span></li>)}</ul>
        <p className="text-sm text-ink-soft">Previsión de Open-Meteo. Antes de salir mira los avisos de AEMET.</p>
      </>}
    </div>}
    {resumen && <button type="button" className="chip" onClick={resumen.verDetalle}>Ver el detalle en Consejos</button>}
  </section>;
}
