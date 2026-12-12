"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RutaMedida } from "@/lib/asesor";
import { incorporarLectura, inicioSeguimiento, prepararRecorrido, ritmo, type Lectura } from "@/lib/peak/seguimiento";
import type { RouteDetail } from "@/lib/peak/types";
import { DatosRuta } from "./DatosRuta";
import { MapaRuta } from "./MapaRuta";
import { PerfilSubida } from "./PerfilSubida";
import { useRuta } from "./useRuta";

const numero = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
const tiempo = (segundos: number) =>
  [Math.floor(segundos / 3600), Math.floor(segundos / 60) % 60, Math.floor(segundos) % 60].map((n) => String(n).padStart(2, "0")).join(":");

export function SeguirRuta({ id }: { id: string }) {
  const { ruta, medida, cargandoMedida, error, reintentar } = useRuta(id);
  return <section className="mx-auto max-w-6xl space-y-4 px-4 py-8">
    <Link href={`/rutas/${id}`} className="chip">Volver a la ficha</Link>
    {ruta ? <SeguimientoRuta ruta={ruta} medida={medida} cargandoMedida={cargandoMedida} /> : <div aria-live="polite">
      <p>{error ? "No hemos podido abrir esta ruta. Comprueba el enlace o la conexión." : "Buscando el recorrido…"}</p>
      {error && <button className="btn btn-outline mt-3" onClick={reintentar}>Reintentar</button>}
    </div>}
  </section>;
}

type Fase = "lista" | "en marcha" | "pausa" | "resumen";

function SeguimientoRuta({ ruta, medida, cargandoMedida }: { ruta: RouteDetail; medida?: RutaMedida; cargandoMedida: boolean }) {
  const [fase, setFase] = useState<Fase>("lista");
  const [estado, setEstado] = useState(inicioSeguimiento);
  const [segundos, setSegundos] = useState(0);
  const [error, setError] = useState("");
  const reloj = useRef({ inicio: 0, acumulado: 0 });
  const recorrido = useMemo(() => prepararRecorrido(ruta.track, medida?.km ?? ruta.km, medida?.circular === false, Boolean(medida)), [ruta, medida]);
  const stop = useRef<() => void>(() => undefined);
  const activo = fase === "en marcha";

  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    let primera = true;
    let bloqueo: WakeLockSentinel | undefined;
    let solicitando = false;
    async function bloquearPantalla() {
      if (!vigente || !navigator.wakeLock || document.visibilityState !== "visible" || solicitando || (bloqueo && !bloqueo.released)) return;
      solicitando = true;
      try {
        const nuevo = await navigator.wakeLock.request("screen");
        if (vigente) bloqueo = nuevo;
        else await nuevo.release();
      } catch {
        // El aviso en pantalla sigue visible cuando no se puede mantener despierto el móvil.
      } finally {
        solicitando = false;
      }
    }

    const intervalo = window.setInterval(() => {
      setSegundos((reloj.current.acumulado + performance.now() - reloj.current.inicio) / 1000);
    }, 1000);
    const limpiar = () => {
      if (!vigente) return;
      vigente = false;
      navigator.geolocation.clearWatch(watch);
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", bloquearPantalla);
      if (bloqueo) void bloqueo.release().catch(() => undefined);
    };
    stop.current = limpiar;

    const watch = navigator.geolocation.watchPosition(({ coords, timestamp }) => {
      if (!vigente) return;
      if (coords.accuracy > 50) {
        setError("La señal del GPS es floja. Busca un sitio más despejado.");
        return;
      }
      const lectura: Lectura = { lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy, timestamp };
      const nuevaTanda = primera;
      primera = false;
      setError("");
      setEstado((previo) => incorporarLectura(previo, lectura, recorrido, medida?.perfil, nuevaTanda));
    }, (fallo) => {
      if (!vigente) return;
      setError(fallo.code === fallo.PERMISSION_DENIED
        ? "Permiso de ubicación denegado. Actívalo para PEAK en tu navegador."
        : "Sin señal GPS. Busca un sitio despejado y deja que el móvil vuelva a intentarlo.");
      if (fallo.code === fallo.PERMISSION_DENIED) {
        reloj.current.acumulado += performance.now() - reloj.current.inicio;
        setSegundos(reloj.current.acumulado / 1000);
        limpiar();
        setFase("pausa");
      }
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    document.addEventListener("visibilitychange", bloquearPantalla);
    void bloquearPantalla();
    return limpiar;
  }, [activo, recorrido, medida]);

  function empezar() {
    if (!navigator.geolocation) {
      setError("Este navegador no puede acceder a tu ubicación.");
      return;
    }
    reloj.current.inicio = performance.now();
    setError("Buscando señal GPS…");
    setFase("en marcha");
  }

  function parar(destino: "pausa" | "resumen") {
    if (activo) {
      stop.current();
      reloj.current.acumulado += performance.now() - reloj.current.inicio;
      setSegundos(reloj.current.acumulado / 1000);
    }
    setError("");
    setFase(destino);
  }

  const posicion = estado.posicion;
  const progreso = estado.progreso;
  const desviado = progreso !== undefined && progreso.separacionM > 100;
  const paso = ritmo(estado.metros, segundos);
  const resumen = fase === "resumen";
  const velocidad = resumen && segundos > 0 ? estado.metros * 3.6 / segundos : activo && !error ? estado.velocidad : undefined;

  return <>
    <h1 className="text-3xl [overflow-wrap:anywhere] sm:text-5xl">{ruta.name}</h1>
    <div className="ticket isolate h-[min(60dvh,34rem)] min-h-64 overflow-hidden">
      <MapaRuta route={ruta} posicion={posicion && [posicion.lat, posicion.lon]} />
    </div>
    <div className="ticket space-y-4 p-4 sm:p-6">
      <h2 className="text-2xl">{resumen ? "Resumen de tu ruta" : "Seguimiento en directo"}</h2>
      <DatosRuta datos={[
        { titulo: "Tiempo", valor: tiempo(segundos), icono: "tiempo" },
        { titulo: "Distancia hecha", valor: `${numero(estado.metros / 1000)} km`, icono: "distancia" },
        { titulo: "Subida hecha", valor: medida?.perfil && progreso ? `+${Math.round(estado.subidaM)} m` : "—", icono: "subida" },
        { titulo: "Falta", valor: progreso && !desviado ? `${numero(progreso.faltaKm)} km` : "—", icono: "rutas" },
        { titulo: "Ritmo", valor: paso === undefined ? "—" : `${numero(paso)} min/km`, icono: "tiempo" },
        { titulo: resumen ? "Velocidad media" : "Velocidad", valor: velocidad === undefined ? "—" : `${numero(velocidad)} km/h`, icono: "flecha" },
      ]} />
      <PerfilSubida perfil={medida?.perfil} kmActual={desviado ? undefined : progreso?.km} />
      <div role="status">
        {error && <p className="rounded-field bg-gold-wash p-3">{error}</p>}
        {desviado && <p className="rounded-field bg-gold-wash p-3 font-bold">Estás a más de 100 m del recorrido. Mira el mapa antes de seguir.</p>}
      </div>
      <p className="font-bold">Deja la pantalla encendida; esto no sustituye a un GPS</p>
      <p>Tu posición se queda en este móvil.</p>
      {!resumen && <div className="flex flex-wrap gap-3">
        {recorrido.metros > 0 && (activo
          ? <button className="btn btn-primary" onClick={() => parar("pausa")}>Pausar</button>
          : <button className="btn btn-primary" disabled={cargandoMedida} onClick={empezar}>{fase === "pausa" ? "Seguir" : "Empezar"}</button>)}
        {fase !== "lista" && <button className="btn btn-outline" onClick={() => parar("resumen")}>Resumen</button>}
      </div>}
      {!recorrido.metros && <p>No hay un recorrido disponible para seguir.</p>}
    </div>
  </>;
}
