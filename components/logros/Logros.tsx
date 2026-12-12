"use client";

import { useState } from "react";
import { Icono } from "@/components/iconos";
import { Anillo } from "@/components/ui/Anillo";
import { ACTIVIDADES } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { calcularLogros } from "@/lib/demo/logros";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";

const progreso = calcularLogros(ACTIVIDADES);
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
  const [filtro, fijarFiltro] = useState<Filtro>("Todas");
  const [meta, fijarMeta] = useDemo("logros:meta-rutas", METAS[0] ?? 20);
  const { preferencias } = usePreferencias();
  const insignias = progreso.insignias.filter(({ conseguida }) => filtro === "Todas" || conseguida === (filtro === "Conseguidas"));

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="ticket flex min-w-0 flex-wrap items-center gap-5 p-4 sm:p-6" aria-labelledby="nivel">
          <Anillo valor={progreso.xpNivel / progreso.xpPorNivel} etiqueta={`Progreso del nivel ${progreso.nivel}`} className="size-32 shrink-0">
            <span className="block text-xs font-bold">Nivel</span>
            <span className="text-4xl font-extrabold">{progreso.nivel}</span>
          </Anillo>
          <div className="min-w-0 flex-[1_1_12rem] space-y-3">
            <h2 id="nivel" className="text-2xl">Nivel {progreso.nivel}</h2>
            <p className="text-ink-soft">{FORMATO.format(progreso.xp)} XP en total</p>
            <Medidor titulo="XP de este nivel" valor={progreso.xpNivel} maximo={progreso.xpPorNivel} />
            <p className="text-sm text-ink-soft">Te faltan {progreso.xpPorNivel - progreso.xpNivel} XP para subir de nivel.</p>
          </div>
        </section>
        <section className="on-dark rounded-panel bg-house p-4 text-white sm:p-6" aria-labelledby="racha">
          <p className="eyebrow flex items-center gap-2"><Icono nombre="actividad" /> Racha semanal</p>
          <h2 id="racha" className="mt-2 text-3xl">{progreso.racha} {progreso.racha === 1 ? "semana" : "semanas"}</h2>
          <p className="mt-2 text-white/85">Una ruta de lunes a domingo mantiene la racha.</p>
        </section>
      </div>

      <section className="ticket space-y-4 p-4 sm:p-6" aria-labelledby="insignias">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="insignias" className="text-2xl">Insignias</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar insignias">
            {FILTROS.map((opcion) => (
              <button key={opcion} type="button" className="chip text-sm" aria-pressed={filtro === opcion}
                onClick={() => fijarFiltro(opcion)}>{opcion}</button>
            ))}
          </div>
        </div>
        <p role="status" className="sr-only">{insignias.length} insignias visibles</p>
        {insignias.length === 0 && <p>No hay insignias en este filtro.</p>}
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {insignias.map((insignia) => (
            <li key={insignia.id} className="flex min-w-0 gap-3 rounded-field bg-white/70 p-3">
              <svg viewBox="0 0 24 24" className={`size-11 shrink-0 rounded-full p-2.5 ${insignia.conseguida ? "bg-mint text-accent" : "bg-paper text-ink-soft"}`}
                fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={TRAZOS[insignia.id]} />
              </svg>
              <div className="min-w-0 wrap-anywhere">
                <h3>{insignia.titulo}</h3>
                <p className="mt-1 text-sm text-ink-soft">{insignia.detalle}</p>
                <p className="mt-1 text-xs font-bold">{insignia.conseguida ? "Conseguida" : "Bloqueada"}</p>
              </div>
            </li>
          ))}
        </ul>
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
