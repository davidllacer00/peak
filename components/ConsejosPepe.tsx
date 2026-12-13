"use client";

import { consejosDelDia, consejosGenerales, equipoDeRuta, type Consejo, type DatosConsejo } from "@/lib/consejos";
import { field } from "./AuthForm";
import { AVISO_APROXIMADO, dia, VEREDICTOS, type usePrevision } from "./usePrevision";

const bonito = (fecha: string) => new Date(`${fecha}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

function Desplegable({ titulo, abierto, children }: { titulo: string; abierto?: boolean; children: React.ReactNode }) {
  return <details className="ticket group p-4" open={abierto}>
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-lg font-extrabold">
      {titulo}<span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
    </summary>
    <div className="mt-3 space-y-3">{children}</div>
  </details>;
}

function Lista({ consejos }: { consejos: Consejo[] }) {
  return <ul className="space-y-3">{consejos.map((c) => <li key={c.titulo}><strong className="block">{c.titulo}</strong>{c.texto}</li>)}</ul>;
}

export function ConsejosPepe({ ruta, delEquipo = [], prevision: elegido }: { ruta: DatosConsejo; delEquipo?: string[]; prevision: ReturnType<typeof usePrevision> }) {
  const { fecha, setFecha, hora, setHora, datos: prevision, estado, mirar } = elegido;

  return <div className="space-y-3">
    <h2 className="text-xl">Lo que te diría Tío Pepe</h2>

    <Desplegable titulo="Consejos generales" abierto>
      <Lista consejos={consejosGenerales(ruta)} />
      {delEquipo.length > 0 && <ul className="list-disc space-y-2 pl-5">{delEquipo.map((t) => <li key={t}>{t}</li>)}</ul>}
    </Desplegable>

    <Desplegable titulo="El día que vas" abierto={Boolean(prevision)}>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void mirar(); }}>
        <label className="font-bold">Día<input type="date" required className={field} min={dia()} max={dia(15)} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <label className="font-bold">Salida<input type="time" required className={field} value={hora} onChange={(e) => setHora(e.target.value)} /></label>
        <button type="submit" className="btn btn-primary">¿Cómo pinta?</button>
      </form>
      <p role="status" className="empty:hidden">{estado}</p>
      {prevision ? <>
        <p className="text-xl font-bold">{VEREDICTOS[prevision.veredicto]}</p>
        {prevision.motivos.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{prevision.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
        <p className="rounded-field bg-mint p-3 first-letter:uppercase">{bonito(fecha)}: {prevision.tiempo.cielo_dominante}, de {Math.round(prevision.tiempo.temperatura.min_c)} a {Math.round(prevision.tiempo.temperatura.max_c)} °C, lluvia {Math.round(prevision.tiempo.lluvia.prob_max_pct)} %. {prevision.fin === "24:00" ? "Saliendo a esa hora no terminas dentro del día." : `Acabarías hacia las ${prevision.fin}.`}</p>
        {prevision.aproximado && <p className="text-sm">{AVISO_APROXIMADO}</p>}
        <Lista consejos={consejosDelDia(ruta, prevision.tiempo, prevision.tiempo.cielo_dominante, prevision.veredicto)} />
        <p className="text-sm text-ink-soft">Previsión de Open-Meteo. Antes de salir mira los avisos de AEMET.</p>
      </> : <p className="text-sm text-ink-soft">Dime qué día vas y te cuento. La previsión llega hasta dos semanas.</p>}
    </Desplegable>

    <Desplegable titulo="Qué llevar">
      <p className="text-sm text-ink-soft">{prevision ? `Ajustado al parte del ${bonito(fecha)}.` : "Lo de siempre para esta ruta. Elige el día en «El día que vas» y lo ajusto al tiempo."}</p>
      <ul className="grid gap-2 sm:grid-cols-2">{equipoDeRuta(ruta, prevision?.equipo).map((p) => <li key={p.nombre} className="rounded-field border border-line bg-card/60 p-3">
        <strong className="block">{p.nombre}</strong>
        <span className="text-sm text-ink-soft">{p.porElDia ? "Por el tiempo de ese día · " : ""}{p.prioridad}. {p.frase}</span>
      </li>)}</ul>
    </Desplegable>
  </div>;
}
