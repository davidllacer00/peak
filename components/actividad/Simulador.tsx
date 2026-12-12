"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DatosRuta } from "@/components/DatosRuta";
import { Icono } from "@/components/iconos";
import { MapaRuta } from "@/components/MapaRuta";
import { PerfilSubida } from "@/components/PerfilSubida";
import type { RutaMedida } from "@/lib/asesor";
import { proximoGiro, puntoEn, subidaHasta } from "@/lib/demo/actividad";
import { RUTAS_DEMO, type RutaDemo } from "@/lib/demo/datos";
import { getRoute } from "@/lib/peak/api";
import { alturaEn, prepararRecorrido, proyectar } from "@/lib/peak/seguimiento";
import type { RouteDetail } from "@/lib/peak/types";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { duracion, numero } from "./formato";

type Carga = { ruta: RouteDetail; medida?: RutaMedida } | "error";
type Fase = "lista" | "activa" | "pausa" | "finalizada" | "guardada";
const ACELERACION = 120;

function tiempoSimulado(reloj: { inicio: number; acumulado: number }, limite: number) {
  return Math.min(limite, reloj.acumulado + (performance.now() - reloj.inicio) * ACELERACION / 1000);
}

/** La navegación simulada (la grabación tiene su propia pantalla en `Grabar.tsx`). */
export function Simulador({ inicial }: { inicial?: RutaDemo }) {
  const rutas = inicial && !RUTAS_DEMO.some((ruta) => ruta.id === inicial.id) ? [inicial, ...RUTAS_DEMO] : RUTAS_DEMO;
  const [id, setId] = useState(inicial?.id ?? RUTAS_DEMO[0]?.id ?? "");
  const [bloqueada, setBloqueada] = useState(false);
  const ejemplo = rutas.find((ruta) => ruta.id === id);
  if (!ejemplo) return <p>No hay rutas de ejemplo disponibles.</p>;

  return <div className="space-y-4">
    <div className="ticket flex flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
      <label className="grid min-w-0 flex-1 basis-64 gap-2 font-semibold">
        Elige una ruta
        <select className="field w-full min-w-0 truncate disabled:opacity-70" value={id} disabled={bloqueada}
          onChange={(evento) => setId(evento.target.value)}>
          {rutas.map((ruta) => <option key={ruta.id} value={ruta.id}>{ruta.nombre}</option>)}
        </select>
      </label>
    </div>
    <CargarRuta key={id} ejemplo={ejemplo} bloquearRuta={setBloqueada} />
  </div>;
}

function CargarRuta({ ejemplo, bloquearRuta }: { ejemplo: RutaDemo; bloquearRuta: (bloquear: boolean) => void }) {
  const { carga, recorrido, reintentar } = useRecorrido(ejemplo);

  if (!carga) return <p className="ticket p-4" role="status">Cargando el recorrido…</p>;
  if (carga === "error" || !recorrido?.metros) return <div className="ticket space-y-3 p-4">
    <p role="status">No hemos podido cargar el trazado. Prueba otra vez o elige otra ruta.</p>
    <button className="btn btn-outline" onClick={reintentar}>Reintentar</button>
  </div>;

  return <Sesion ejemplo={ejemplo} carga={carga} recorrido={recorrido} bloquearRuta={bloquearRuta} />;
}

/** Reloj y posición de la demo sobre un recorrido real. Lo comparten Grabar y Navegar. */
export function useSimulacion({ ejemplo, carga, recorrido, alEmpezar }: {
  ejemplo: RutaDemo;
  carga: Exclude<Carga, "error">;
  recorrido: ReturnType<typeof prepararRecorrido>;
  alEmpezar?: () => void;
}) {
  const [fase, setFase] = useState<Fase>("lista");
  const [segundos, setSegundos] = useState(0);
  const [desvio, setDesvio] = useState(false);
  const cronometro = useRef({ inicio: 0, acumulado: 0 });
  const { medida } = carga;
  const perfil = medida?.perfil && medida.perfil.length >= 2 ? medida.perfil : undefined;
  const duracionTotal = Math.max(1, medida?.duracionMin ?? ejemplo.duracionMin) * 60;

  function avanzar() {
    cronometro.current = { inicio: performance.now(), acumulado: segundos };
    alEmpezar?.();
    setFase("activa");
  }

  useEffect(() => {
    if (fase !== "activa" || desvio) return;
    const timer = window.setInterval(() => {
      const siguiente = tiempoSimulado(cronometro.current, duracionTotal);
      setSegundos(siguiente);
      if (siguiente >= duracionTotal) setFase("finalizada");
    }, 250);
    return () => window.clearInterval(timer);
  }, [fase, desvio, duracionTotal]);

  const parte = segundos / duracionTotal;
  const km = parte * recorrido.km;
  const metros = parte * recorrido.metros;
  const kmPerfil = parte * (perfil?.at(-1)?.[0] ?? recorrido.km);
  const subidaTotal = perfil ? subidaHasta(perfil, perfil.at(-1)![0]) : ejemplo.desnivelM;
  const subida = perfil ? subidaHasta(perfil, kmPerfil) : parte * subidaTotal;
  const posicion = useMemo((): [number, number] | undefined => {
    const punto = puntoEn(recorrido, metros);
    if (!punto) return;
    if (!desvio) return [punto.lat, punto.lon];
    // Busca un punto claramente separado incluso en trazados que se cruzan.
    const opciones = [0.002, -0.002, 0.004, -0.004].map((delta) => ({ lat: punto.lat + delta, lon: punto.lon }));
    const fuera = opciones.find((candidato) => (proyectar(recorrido, candidato)?.separacionM ?? 0) > 100) ?? opciones[0]!;
    return [fuera.lat, fuera.lon];
  }, [metros, recorrido, desvio]);

  function detenerReloj() {
    if (fase === "activa" && !desvio) {
      setSegundos(tiempoSimulado(cronometro.current, duracionTotal));
    }
  }

  return {
    fase, segundos, desvio, perfil, duracionTotal, parte, km, metros, kmPerfil, subidaTotal, subida, posicion,
    altitud: perfil ? `${numero(alturaEn(perfil, kmPerfil))} m` : "—",
    avanzar,
    pausar: () => { detenerReloj(); setFase("pausa"); },
    finalizar: () => { detenerReloj(); setFase("finalizada"); setDesvio(false); },
    guardada: () => setFase("guardada"),
    reiniciar: () => { setSegundos(0); setDesvio(false); setFase("lista"); },
    alternarDesvio: () => {
      if (desvio && fase === "activa") avanzar();
      else detenerReloj();
      setDesvio(!desvio);
    },
  };
}

/** Carga el recorrido y las medidas de una ruta de la demo. */
export function useRecorrido(ejemplo: RutaDemo) {
  const [carga, setCarga] = useState<{ id: string; dato: Carga }>();
  const [intento, setIntento] = useState(0);
  const id = ejemplo.id;

  useEffect(() => {
    const control = new AbortController();
    const { signal } = control;
    const medidas = fetch(`/api/medidas?id=${encodeURIComponent(id)}`, { signal })
      .then(async (respuesta) => respuesta.ok ? await respuesta.json() as RutaMedida : undefined)
      .catch(() => undefined);

    Promise.all([getRoute(id, signal), medidas]).then(([ruta, medida]) => {
      if (!signal.aborted) setCarga({ id, dato: { ruta, medida } });
    }).catch(() => {
      if (!signal.aborted) setCarga({ id, dato: "error" });
    });
    return () => control.abort();
  }, [id, intento]);

  const actual = carga?.id === id ? carga.dato : undefined;
  const recorrido = useMemo(() => actual && actual !== "error"
    ? prepararRecorrido(actual.ruta.track, actual.medida?.km ?? ejemplo.km, actual.medida?.circular === false, Boolean(actual.medida))
    : undefined, [actual, ejemplo.km]);

  return { carga: actual, recorrido, reintentar: () => { setCarga(undefined); setIntento((i) => i + 1); } };
}

function Sesion({ ejemplo, carga, recorrido, bloquearRuta }: {
  ejemplo: RutaDemo;
  carga: Exclude<Carga, "error">;
  recorrido: ReturnType<typeof prepararRecorrido>;
  bloquearRuta: (bloquear: boolean) => void;
}) {
  const sim = useSimulacion({ ejemplo, carga, recorrido, alEmpezar: () => bloquearRuta(true) });
  const { fase, desvio, perfil, duracionTotal, parte, km, metros, kmPerfil, subidaTotal, subida, posicion, altitud, segundos, avanzar } = sim;
  const { preferencias: { unidades } } = usePreferencias();
  const { ruta } = carga;
  const terminado = fase === "finalizada";
  const iniciada = fase === "activa" || fase === "pausa";

  function reiniciar() {
    sim.reiniciar();
    bloquearRuta(false);
  }

  const giro = iniciada && !desvio ? proximoGiro(recorrido, metros) : undefined;
  const pista = giro ? `Gira a la ${giro.lado} en unos ${numero(giro.metros)} m` : "Sigue el trazado";

  return <section className="ticket space-y-4 p-4 sm:p-6" aria-label="Navegación">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl">{ejemplo.nombre}</h2>
      <p className="text-sm text-ink-soft">1 segundo equivale a 2 minutos de ruta.</p>
    </div>
    <div role="status" className={`flex items-center gap-2 rounded-field p-3 font-semibold ${desvio ? "border border-danger bg-gold-wash" : "bg-mint"}`}>
      <Icono nombre={desvio ? "info" : "brujula"} />
      {desvio ? "Fuera del trazado simulado. Vuelve al trazado para seguir."
        : terminado ? (parte === 1 ? "Has llegado al final" : "Navegación finalizada")
        : fase === "pausa" ? "Navegación en pausa" : fase === "lista" ? "Todo listo para empezar" : pista}
    </div>
    <div className="relative isolate h-80 overflow-hidden rounded-field bg-paper-2 sm:h-[30rem]">
      <MapaRuta route={ruta} posicion={posicion} etiquetaPosicion="Posición simulada" />
    </div>
    <DatosRuta datos={[
      { titulo: "Distancia restante", valor: distancia(recorrido.km - km, unidades), icono: "distancia" },
      { titulo: "Tiempo restante", valor: duracion((duracionTotal - segundos) / 60), icono: "tiempo" },
      { titulo: "Altitud", valor: altitud, icono: "rutas" },
      { titulo: "Subida restante", valor: `+${numero(subidaTotal - subida)} m`, icono: "subida" },
    ]} />
    {!perfil && <p className="text-sm text-ink-soft">El perfil y la altitud no están disponibles. La subida es estimada.</p>}
    <div className="flex flex-wrap gap-2">
      {fase === "lista" && <button className="btn btn-primary" onClick={avanzar}><Icono nombre="play" /> Iniciar</button>}
      {fase === "activa" && <button className="btn btn-primary" onClick={sim.pausar}><Icono nombre="pausa" /> Pausar</button>}
      {fase === "pausa" && <button className="btn btn-primary" onClick={avanzar}><Icono nombre="play" /> Reanudar</button>}
      {iniciada && <button className="btn btn-outline" onClick={sim.finalizar}><Icono nombre="parar" /> Finalizar</button>}
      {iniciada && <button className="chip" onClick={sim.alternarDesvio}>{desvio ? "Volver al trazado" : "Simular desvío"}</button>}
      {terminado && <button className="btn btn-primary" onClick={reiniciar}>Nueva navegación</button>}
    </div>
    <PerfilSubida perfil={perfil} kmActual={desvio ? undefined : kmPerfil} />
  </section>;
}
