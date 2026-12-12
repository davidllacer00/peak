"use client";

import { useEffect, useState } from "react";
import { Icono } from "@/components/iconos";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { RUTAS_DEMO } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { numero } from "./formato";

const INICIALES: string[] = [];
const LIMITE_MB = 100;
const DURACION_MS = 2200;
const rutas = RUTAS_DEMO.slice(0, 5).map((ruta) => ({ ...ruta, mb: Math.round(ruta.km * 0.6 + 4) }));

export function Descargas() {
  return <Pantalla area="actividad" titulo="Descargas" marca={<DemoMarca>Descargas simuladas</DemoMarca>}>
    <SoloConDemos><DescargasDemo /></SoloConDemos>
  </Pantalla>;
}

function DescargasDemo() {
  const [descargadas, guardar] = useDemo("descargas", INICIALES);
  const [enCurso, setEnCurso] = useState<{ id: string; inicio: number }>();
  const [progreso, setProgreso] = useState(0);
  const { preferencias } = usePreferencias();
  const usado = rutas.filter(({ id }) => descargadas.includes(id)).reduce((total, { mb }) => total + mb, 0);

  useEffect(() => {
    if (!enCurso) return;
    const timer = window.setInterval(() => {
      const parte = Math.min(1, (performance.now() - enCurso.inicio) / DURACION_MS);
      setProgreso(parte);
      if (parte === 1) {
        window.clearInterval(timer);
        guardar((actual) => actual.includes(enCurso.id) ? actual : [...actual, enCurso.id]);
        setEnCurso(undefined);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [enCurso, guardar]);

  return <>
    <p className="flex items-center gap-2 rounded-field border border-gold bg-gold-wash p-3 font-semibold">
      <Icono nombre="info" /> No se descarga ningún archivo. Nada estará disponible sin conexión.
    </p>
    <section className="ticket space-y-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl" id="almacenamiento-demo">Espacio simulado</h2>
        <p className="text-sm text-ink-soft">{numero(usado)} de {LIMITE_MB} MB</p>
      </div>
      <div className="h-3 overflow-hidden rounded-pill bg-mint" role="meter" aria-labelledby="almacenamiento-demo"
        aria-valuemin={0} aria-valuemax={LIMITE_MB} aria-valuenow={usado} aria-valuetext={`${usado} de ${LIMITE_MB} MB`}>
        <div className="h-full origin-left rounded-pill bg-accent" style={{ transform: `scaleX(${usado / LIMITE_MB})` }} />
      </div>
    </section>
    <section className="ticket space-y-3 p-4 sm:p-6">
      <h2 className="text-2xl">Rutas de ejemplo</h2>
      <ul className="divide-y divide-line">
        {rutas.map((ruta) => {
          const descargada = descargadas.includes(ruta.id);
          const descargando = enCurso?.id === ruta.id;
          const porcentaje = Math.floor(progreso * 100);
          return <li key={ruta.id} className="space-y-2 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg">{ruta.nombre}</h3>
                <p className="mt-1 text-sm text-ink-soft">{distancia(ruta.km, preferencias.unidades)} · {ruta.mb} MB estimados</p>
              </div>
              {descargada ? <button className="btn btn-outline" aria-label={`Borrar descarga simulada de ${ruta.nombre}`}
                onClick={() => guardar((actual) => actual.filter((id) => id !== ruta.id))}>Borrar</button>
                : descargando ? <button className="btn btn-outline" onClick={() => setEnCurso(undefined)}>Cancelar</button>
                  : <button className="btn btn-outline" disabled={Boolean(enCurso)}
                    onClick={() => { setProgreso(0); setEnCurso({ id: ruta.id, inicio: performance.now() }); }}>
                    <Icono nombre="descarga" /> Descargar (simulado)
                  </button>}
            </div>
            <div role="status" className="text-sm font-semibold text-ink-soft">
              {descargada ? "Descargada en la demo" : descargando ? "Descargando en la demo…" : ""}
            </div>
            {descargando && <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-pill bg-mint" role="progressbar"
                aria-label={`Descarga simulada de ${ruta.nombre}`} aria-valuenow={porcentaje}>
                <div className={`h-full origin-left rounded-pill bg-accent ${preferencias.menosMovimiento ? "" : "motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear"}`}
                  style={{ transform: `scaleX(${progreso})` }} />
              </div>
              <span className="text-sm tabular-nums">{porcentaje} %</span>
            </div>}
          </li>;
        })}
      </ul>
    </section>
  </>;
}
