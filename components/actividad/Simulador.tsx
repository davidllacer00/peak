"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DatosRuta } from "@/components/DatosRuta";
import { Icono } from "@/components/iconos";
import { MapaRuta } from "@/components/MapaRuta";
import { PerfilSubida } from "@/components/PerfilSubida";
import type { RutaMedida } from "@/lib/asesor";
import { GRABACIONES_INICIALES, proximoGiro, puntoEn, subidaHasta } from "@/lib/demo/actividad";
import { HOY_DEMO, RUTAS_DEMO, type RutaDemo } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { getRoute } from "@/lib/peak/api";
import { alturaEn, prepararRecorrido, proyectar } from "@/lib/peak/seguimiento";
import type { RouteDetail } from "@/lib/peak/types";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { duracion, enUnidades, numero, reloj, ritmo } from "./formato";

type Modo = "grabar" | "navegar";
type Carga = { ruta: RouteDetail; medida?: RutaMedida } | "error";
type Fase = "lista" | "activa" | "pausa" | "finalizada" | "guardada";
const ACELERACION = 120;

function tiempoSimulado(reloj: { inicio: number; acumulado: number }, limite: number) {
  return Math.min(limite, reloj.acumulado + (performance.now() - reloj.inicio) * ACELERACION / 1000);
}

export function Simulador({ modo, inicial }: { modo: Modo; inicial?: RutaDemo }) {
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
      {modo === "grabar" && <Link className="chip max-w-full" href={`/rutas/${id}/seguir`}>Seguimiento con GPS real</Link>}
    </div>
    <CargarRuta key={id} ejemplo={ejemplo} modo={modo} bloquearRuta={setBloqueada} />
  </div>;
}

function CargarRuta({ ejemplo, modo, bloquearRuta }: { ejemplo: RutaDemo; modo: Modo; bloquearRuta: (bloquear: boolean) => void }) {
  const [carga, setCarga] = useState<Carga>();
  const [intento, setIntento] = useState(0);
  const id = ejemplo.id;

  useEffect(() => {
    const control = new AbortController();
    const { signal } = control;
    const medidas = fetch(`/api/medidas?id=${encodeURIComponent(id)}`, { signal })
      .then(async (respuesta) => respuesta.ok ? await respuesta.json() as RutaMedida : undefined)
      .catch(() => undefined);

    Promise.all([getRoute(id, signal), medidas]).then(([ruta, medida]) => {
      if (!signal.aborted) setCarga({ ruta, medida });
    }).catch(() => {
      if (!signal.aborted) setCarga("error");
    });
    return () => control.abort();
  }, [id, intento]);

  const recorrido = useMemo(() => carga && carga !== "error"
    ? prepararRecorrido(carga.ruta.track, carga.medida?.km ?? ejemplo.km, carga.medida?.circular === false, Boolean(carga.medida))
    : undefined, [carga, ejemplo.km]);

  if (!carga) return <p className="ticket p-4" role="status">Cargando el recorrido…</p>;
  if (carga === "error" || !recorrido?.metros) return <div className="ticket space-y-3 p-4">
    <p role="status">No hemos podido cargar el trazado. Prueba otra vez o elige otra ruta.</p>
    <button className="btn btn-outline" onClick={() => { setCarga(undefined); setIntento(intento + 1); }}>Reintentar</button>
  </div>;

  return <Sesion ejemplo={ejemplo} modo={modo} carga={carga} recorrido={recorrido} bloquearRuta={bloquearRuta} />;
}

function Sesion({ ejemplo, modo, carga, recorrido, bloquearRuta }: {
  ejemplo: RutaDemo;
  modo: Modo;
  carga: Exclude<Carga, "error">;
  recorrido: ReturnType<typeof prepararRecorrido>;
  bloquearRuta: (bloquear: boolean) => void;
}) {
  const [fase, setFase] = useState<Fase>("lista");
  const [segundos, setSegundos] = useState(0);
  const [desvio, setDesvio] = useState(false);
  const [, guardarGrabaciones] = useDemo("actividades", GRABACIONES_INICIALES);
  const { preferencias: { unidades } } = usePreferencias();
  const resumen = useRef<HTMLHeadingElement>(null);
  const cronometro = useRef({ inicio: 0, acumulado: 0 });
  const grabar = modo === "grabar";
  const { ruta, medida } = carga;
  const perfil = medida?.perfil && medida.perfil.length >= 2 ? medida.perfil : undefined;
  const duracionTotal = Math.max(1, medida?.duracionMin ?? ejemplo.duracionMin) * 60;
  const terminado = fase === "finalizada";
  const guardada = fase === "guardada";
  const iniciada = fase === "activa" || fase === "pausa";

  function avanzar() {
    cronometro.current = { inicio: performance.now(), acumulado: segundos };
    bloquearRuta(true);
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

  useEffect(() => {
    if (terminado || guardada) resumen.current?.focus();
  }, [terminado, guardada]);

  const parte = segundos / duracionTotal;
  const km = parte * recorrido.km;
  const metros = parte * recorrido.metros;
  const kmPerfil = parte * (perfil?.at(-1)?.[0] ?? recorrido.km);
  const subidaTotal = perfil ? subidaHasta(perfil, perfil.at(-1)![0]) : ejemplo.desnivelM;
  const subida = perfil ? subidaHasta(perfil, kmPerfil) : parte * subidaTotal;
  const altitud = perfil ? `${numero(alturaEn(perfil, kmPerfil))} m` : "—";
  const posicion = useMemo((): [number, number] | undefined => {
    const punto = puntoEn(recorrido, metros);
    if (!punto) return;
    if (!desvio) return [punto.lat, punto.lon];
    // Busca un punto claramente separado incluso en trazados que se cruzan.
    const opciones = [0.002, -0.002, 0.004, -0.004].map((delta) => ({ lat: punto.lat + delta, lon: punto.lon }));
    const fuera = opciones.find((candidato) => (proyectar(recorrido, candidato)?.separacionM ?? 0) > 100) ?? opciones[0]!;
    return [fuera.lat, fuera.lon];
  }, [metros, recorrido, desvio]);

  function reiniciar() {
    setSegundos(0);
    setDesvio(false);
    setFase("lista");
    bloquearRuta(false);
  }

  function guardar() {
    const actividad = { id: `sim-${crypto.randomUUID()}`, fecha: HOY_DEMO, ruta: ejemplo, km, desnivelM: Math.round(subida), minutos: segundos / 60 };
    guardarGrabaciones((actual) => [actividad, ...actual]);
    setFase("guardada");
  }

  function detenerReloj() {
    if (fase === "activa" && !desvio) {
      setSegundos(tiempoSimulado(cronometro.current, duracionTotal));
    }
  }

  function alternarDesvio() {
    if (desvio && fase === "activa") avanzar();
    else detenerReloj();
    setDesvio(!desvio);
  }

  const giro = !grabar && iniciada && !desvio ? proximoGiro(recorrido, metros) : undefined;
  const pista = giro ? `Gira a la ${giro.lado} en unos ${numero(giro.metros)} m` : "Sigue el trazado";
  const velocidad = fase === "activa" ? `${numero(enUnidades(recorrido.km * 3600 / duracionTotal, unidades), 1)} ${unidades}/h` : `0 ${unidades}/h`;
  const datosGrabacion = [
    { titulo: "Tiempo", valor: reloj(segundos), icono: "tiempo" },
    { titulo: "Distancia", valor: distancia(km, unidades), icono: "distancia" },
    { titulo: "Velocidad", valor: velocidad, icono: "actividad" },
    { titulo: "Ritmo medio", valor: ritmo(km, segundos / 60, unidades), icono: "brujula" },
    { titulo: perfil ? "Subida hecha" : "Subida estimada", valor: `+${numero(subida)} m`, icono: "subida" },
    { titulo: "Altitud", valor: altitud, icono: "rutas" },
  ] satisfies Parameters<typeof DatosRuta>[0]["datos"];

  return <section className="ticket space-y-4 p-4 sm:p-6" aria-label={grabar ? "Grabación" : "Navegación"}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl">{ejemplo.nombre}</h2>
      <p className="text-sm text-ink-soft">1 segundo equivale a 2 minutos de ruta.</p>
    </div>
    {!grabar && <div role="status" className={`flex items-center gap-2 rounded-field p-3 font-semibold ${desvio ? "border border-danger bg-gold-wash" : "bg-mint"}`}>
      <Icono nombre={desvio ? "info" : "brujula"} />
      {desvio ? "Fuera del trazado simulado. Vuelve al trazado para seguir."
        : terminado ? (parte === 1 ? "Has llegado al final" : "Navegación finalizada")
        : fase === "pausa" ? "Navegación en pausa" : fase === "lista" ? "Todo listo para empezar" : pista}
    </div>}
    <div className={`relative isolate overflow-hidden rounded-field bg-paper-2 ${grabar ? "h-64 sm:h-88" : "h-80 sm:h-[30rem]"}`}>
      <MapaRuta route={ruta} posicion={posicion} etiquetaPosicion="Posición simulada" />
    </div>
    {grabar ? !(terminado || guardada) && <DatosRuta datos={datosGrabacion} /> : <DatosRuta datos={[
      { titulo: "Distancia restante", valor: distancia(recorrido.km - km, unidades), icono: "distancia" },
      { titulo: "Tiempo restante", valor: duracion((duracionTotal - segundos) / 60), icono: "tiempo" },
      { titulo: "Altitud", valor: altitud, icono: "rutas" },
      { titulo: "Subida restante", valor: `+${numero(subidaTotal - subida)} m`, icono: "subida" },
    ]} />}
    {!perfil && <p className="text-sm text-ink-soft">El perfil y la altitud no están disponibles. La subida es estimada.</p>}
    {fase === "pausa" && grabar && <p role="status" className="font-semibold">Grabación en pausa</p>}
    {grabar && (terminado || guardada) && <div className="space-y-3 rounded-field bg-mint p-3">
      <h3 ref={resumen} tabIndex={-1} className="text-xl">{guardada ? "Salida guardada" : "Resumen de la grabación"}</h3>
      <DatosRuta datos={datosGrabacion.filter(({ titulo }) => titulo !== "Velocidad")} />
      {guardada ? <div className="flex flex-wrap gap-2">
        <Link href="/actividad" className="btn btn-primary">Ver historial</Link>
        <button className="btn btn-outline" onClick={reiniciar}>Nueva grabación</button>
      </div> : <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={guardar}>Guardar en la demo</button>
        <button className="btn btn-outline" onClick={reiniciar}>Descartar</button>
      </div>}
    </div>}
    {!(grabar && (terminado || guardada)) && <div className="flex flex-wrap gap-2">
      {fase === "lista" && <button className="btn btn-primary" onClick={avanzar}><Icono nombre="play" /> Iniciar</button>}
      {fase === "activa" && <button className="btn btn-primary" onClick={() => { detenerReloj(); setFase("pausa"); }}><Icono nombre="pausa" /> Pausar</button>}
      {fase === "pausa" && <button className="btn btn-primary" onClick={avanzar}><Icono nombre="play" /> Reanudar</button>}
      {iniciada && <button className="btn btn-outline" onClick={() => { detenerReloj(); setFase("finalizada"); setDesvio(false); }}>
        <Icono nombre="parar" /> Finalizar
      </button>}
      {!grabar && iniciada && <button className="chip" onClick={alternarDesvio}>
        {desvio ? "Volver al trazado" : "Simular desvío"}
      </button>}
      {!grabar && terminado && <button className="btn btn-primary" onClick={reiniciar}>Nueva navegación</button>}
    </div>}
    {!grabar && <PerfilSubida perfil={perfil} kmActual={desvio ? undefined : kmPerfil} />}
  </section>;
}
