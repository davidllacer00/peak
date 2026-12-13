"use client";

import { useState } from "react";
import { Icono } from "@/components/iconos";
import { Anillo } from "@/components/ui/Anillo";
import { useActividades } from "@/lib/actividad-hechas";
import { hoy } from "@/lib/hechas";
import { useDemo } from "@/lib/demo/estado";
import { calcularLogros } from "@/lib/demo/logros";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";

const METAS = [20, 25, 30];
const FORMATO = new Intl.NumberFormat("es-ES");
type Filtro = "Todas" | "Conseguidas" | "Pendientes";
const FILTROS: Filtro[] = ["Todas", "Conseguidas", "Pendientes"];

const TRAZOS = {
  paso: "M6 22V3m0 1h13l-3 4 3 4H6",
  distancia: "M3 17 17 3l4 4L7 21z M9 17l-2-2m6-2-2-2m6-2-2-2",
  subida: "M3 20h18 M4 17 10 8l3 4 3-7 5 12 M6 7V2m-2 2 2-2 2 2",
  rutas: "M4 20h12a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h9 M17 8l-3-3m3 3-3 3",
  sierras: "m2 20 7-11 4 6 3-5 6 10z M17 4v4m-2-2h4",
  racha: "M12 2c1 6 7 6 7 12a7 7 0 1 1-14 0c0-2 1-4 3-6 0 4 4 4 4-6z M10 19q-2-3 2-6 4 4 1 6",
  cumbre: "m2 21 9-14 11 14z M11 7V2h7l-2 2 2 2h-7",
  horizonte: "M3 19h18 M6 15a6 6 0 0 1 12 0 M12 2v3 M4 7l2 2m12 0 2-2",
};

const NOMBRES_CORTOS = {
  paso: "Primer paso", distancia: "10 km", subida: "1.000 m", rutas: "5 rutas",
  sierras: "Nueva sierra", racha: "3 semanas", cumbre: "Gran subida", horizonte: "Horizontes",
};
const COLORES = {
  paso: "bg-accent", distancia: "bg-[#24634d]", subida: "bg-[#785c26]", rutas: "bg-house",
  sierras: "bg-[#446037]", racha: "bg-[#8a5336]", cumbre: "bg-[#375759]", horizonte: "bg-[#604868]",
};
const CANDADO = "M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2";
type Insignia = ReturnType<typeof calcularLogros>["insignias"][number];

function Medidor({ titulo, valor, maximo }: { titulo: string; valor: number; maximo: number }) {
  return (
    <div className="space-y-1">
      <p className="flex flex-wrap justify-between gap-x-3 text-sm">
        <strong>{titulo}</strong><span>{FORMATO.format(valor)} / {FORMATO.format(maximo)}</span>
      </p>
      <progress aria-label={titulo} value={Math.min(valor, maximo)} max={maximo}
        className="block h-2.5 w-full appearance-none overflow-hidden rounded-pill bg-mint [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-mint [&::-webkit-progress-value]:bg-accent" />
    </div>
  );
}

export function Logros() {
  const actividades = useActividades();
  const progreso = calcularLogros(actividades, hoy());
  const [filtro, fijarFiltro] = useState<Filtro>("Todas");
  const [seleccion, fijarSeleccion] = useState<Insignia["id"]>();
  const [meta, fijarMeta] = useDemo("logros:meta-rutas", METAS[0] ?? 20);
  const { preferencias } = usePreferencias();
  const insignias = progreso.insignias.filter(({ conseguida }) => filtro === "Todas" || conseguida === (filtro === "Conseguidas"));

  const activa = insignias.find(({ id }) => id === seleccion);

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section className="ticket flex min-w-0 flex-col items-center gap-2 p-4 text-center sm:p-6" aria-label="Nivel y experiencia">
          <Anillo valor={progreso.xpNivel / progreso.xpPorNivel}
            etiqueta={`Nivel ${progreso.nivel}, Explorador de senderos. Progreso`} className="size-44 max-w-full sm:size-52">
            <span className="mb-1 flex justify-center text-accent [&_svg]:size-8"><Icono nombre="rutas" /></span>
            <span className="block text-2xl font-extrabold">Nivel {progreso.nivel}</span>
            <span className="mx-auto block max-w-32 text-xs leading-tight text-ink-soft">Explorador de senderos</span>
          </Anillo>
          <p className="text-sm font-bold" aria-label="XP de este nivel">
            {FORMATO.format(progreso.xpNivel)} / {FORMATO.format(progreso.xpPorNivel)} XP
          </p>
          <details className="text-sm text-ink-soft">
            <summary className="min-h-11 cursor-pointer py-3">Detalle de experiencia</summary>
            <p>{FORMATO.format(progreso.xp)} XP en total</p>
            <p>Te faltan {progreso.xpPorNivel - progreso.xpNivel} XP para subir de nivel.</p>
          </details>
        </section>

        <section className="ticket min-w-0 space-y-3 p-3 sm:p-6" aria-labelledby="insignias">
          <h2 id="insignias" className="text-xl">Insignias</h2>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar insignias">
            {FILTROS.map((opcion) => (
              <button key={opcion} type="button" className="chip min-h-11 px-2 text-sm" aria-pressed={filtro === opcion}
                onClick={() => { fijarFiltro(opcion); fijarSeleccion(undefined); }}>{opcion}</button>
            ))}
          </div>
          <p role="status" className="sr-only">{insignias.length} insignias visibles</p>
          {insignias.length === 0 && <p>No hay insignias en este filtro.</p>}
          <ul className="grid grid-cols-3 gap-1 sm:gap-2">
            {insignias.map((insignia) => (
              <li key={insignia.id} className="min-w-0">
                <button type="button" aria-expanded={activa?.id === insignia.id}
                  aria-label={`${insignia.titulo}, ${insignia.conseguida ? "conseguida" : "bloqueada"}`}
                  onClick={() => fijarSeleccion(activa?.id === insignia.id ? undefined : insignia.id)}
                  className="flex min-h-11 w-full cursor-pointer flex-col items-center gap-1 rounded-field p-1 text-center hover:bg-mint aria-expanded:bg-mint">
                  <span className={`grid size-14 place-items-center text-white [clip-path:polygon(50%_0,96%_25%,96%_75%,50%_100%,4%_75%,4%_25%)] ${insignia.conseguida ? COLORES[insignia.id] : "bg-gray-500"}`}>
                    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor"
                      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={insignia.conseguida ? TRAZOS[insignia.id] : CANDADO} />
                    </svg>
                  </span>
                  <span className="text-xs font-bold wrap-anywhere">{NOMBRES_CORTOS[insignia.id]}</span>
                </button>
              </li>
            ))}
          </ul>
          <div role="status">
            {activa && <div className="rounded-field bg-mint p-3">
              <h3>{activa.titulo}</h3>
              <p className="text-sm">{activa.detalle}</p>
              <p className="text-xs font-bold">{activa.conseguida ? "Conseguida" : "Bloqueada"}</p>
            </div>}
          </div>
        </section>
      </div>

      <section className="on-dark rounded-panel bg-house p-4 text-white sm:p-6" aria-labelledby="racha">
        <p className="eyebrow flex items-center gap-2"><Icono nombre="actividad" /> Racha semanal</p>
        <h2 id="racha" className="mt-2 text-3xl">{progreso.racha} {progreso.racha === 1 ? "semana" : "semanas"}</h2>
        <p className="mt-2 text-white/85">Una ruta de lunes a domingo mantiene la racha.</p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="ticket space-y-4 p-4 sm:p-6" aria-labelledby="retos">
          <h2 id="retos" className="text-2xl">Retos y metas</h2>
          <Medidor titulo="Dos rutas esta semana" valor={progreso.rutasSemana} maximo={2} />
          <Medidor titulo="Explora seis zonas" valor={progreso.zonas} maximo={6} />
          <div className="space-y-3 border-t border-line pt-3">
            <label className="block text-sm font-semibold">
              Tu meta de rutas
              <select className="field mt-1 block w-full" value={meta} onChange={(evento) => fijarMeta(Number(evento.target.value))}>
                {METAS.map((opcion) => <option key={opcion} value={opcion}>{opcion} rutas</option>)}
              </select>
            </label>
            <Medidor titulo="Rutas completadas" valor={progreso.total.rutas} maximo={meta} />
          </div>
        </section>
        <section className="ticket p-4 sm:p-6" aria-labelledby="records">
          <h2 id="records" className="text-2xl">Récords</h2>
          <dl className="mt-2 divide-y divide-line">
            {progreso.masLarga && (
              <div className="py-3">
                <dt className="text-sm font-bold text-ink-soft">Ruta más larga</dt>
                <dd className="text-xl font-bold">{distancia(progreso.masLarga.km, preferencias.unidades)}</dd>
                <dd className="text-sm">{progreso.masLarga.ruta.nombre}</dd>
              </div>
            )}
            {progreso.mayorSubida && (
              <div className="py-3">
                <dt className="text-sm font-bold text-ink-soft">Mayor desnivel positivo</dt>
                <dd className="text-xl font-bold">+{FORMATO.format(progreso.mayorSubida.desnivelM)} m</dd>
                <dd className="text-sm">{progreso.mayorSubida.ruta.nombre}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>
    </div>
  );
}
