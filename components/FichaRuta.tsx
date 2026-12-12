"use client";

import Link from "next/link";
import { useState } from "react";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Preparacion } from "./explorar/Preparacion";
import { PreguntarPepe } from "./explorar/PreguntarPepe";
import { generarGpx } from "@/lib/peak/gpx";
import { DIFFICULTY_LABEL } from "@/lib/peak/types";
import { Topo } from "./art";
import { DatosRuta } from "./DatosRuta";
import { Favorita } from "./Favorita";
import { FotoConCredito, useFotos } from "./FotosZona";
import { Icono } from "./iconos";
import { MapaRuta } from "./MapaRuta";
import { PerfilSubida } from "./PerfilSubida";
import { TrackShape } from "./TrackShape";
import { useRuta } from "./useRuta";

const numero = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });

export function FichaRuta({ id }: { id: string }) {
  const { ruta, medida, cargandoMedida, error, reintentar } = useRuta(id);
  const inicio = medida?.inicio;
  const { fotos, error: errorFotos } = useFotos(ruta && !cargandoMedida ? (inicio ? [inicio.lat, inicio.lon] : ruta.track.find((tramo) => tramo.length > 0)?.[0]) : undefined);
  const [animacion, setAnimacion] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const portada = fotos?.[0];
  const { preferencias: { unidades } } = usePreferencias();

  async function compartir() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: ruta?.name, url });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      await navigator.clipboard.writeText(url);
      setMensaje("Enlace copiado.");
    } catch {
      setMensaje("Puedes copiar el enlace desde la barra del navegador.");
    }
  }

  if (!ruta) return <div className="mx-auto min-h-dvh max-w-6xl space-y-3 px-4 py-10" aria-live="polite">
    <Link href="/rutas" className="chip">Volver a rutas</Link>
    <p>{error ? "No hemos podido abrir esta ruta. Comprueba el enlace o la conexión." : "Buscando la ruta…"}</p>
    {error && <button className="btn btn-outline" onClick={reintentar}>Reintentar</button>}
  </div>;

  const subida = medida?.desnivelM ?? ruta.elevationGain;
  const tiempo = medida?.duracionMin ?? ruta.durationMin;
  const altura = medida?.altitudMaxM ?? ruta.maxElevation;
  const tieneTrack = ruta.track.some((tramo) => tramo.length > 1);

  const titulo = <div className="velo absolute inset-x-3 bottom-3 p-4 text-ink sm:right-auto sm:max-w-xl sm:p-5">
    {ruta.province && <p className="eyebrow">{ruta.province}</p>}
    <h1 className="text-2xl [overflow-wrap:anywhere] sm:text-4xl">{ruta.name}</h1>
    {medida && <p className="mt-1">{medida.circular ? "Ruta circular" : "Ida y vuelta por el mismo camino"}</p>}
  </div>;

  return <article className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:py-10">
    <header className="ticket relative overflow-hidden">
      {portada ? <FotoConCredito key={portada.url} foto={portada} portada>{titulo}</FotoConCredito> :
        <div className="relative h-[27rem] bg-house text-mint sm:h-[34rem]"><Topo className="size-full opacity-70" />{titulo}</div>}
      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <Link href="/rutas" className="icon-btn" aria-label="Volver a rutas"><Icono nombre="volver" /></Link>
        <div className="flex gap-2">
          <button type="button" className="icon-btn" aria-label="Compartir ruta" onClick={() => void compartir()}><Icono nombre="compartir" /></button>
          <Favorita id={id} nombre={ruta.name} />
        </div>
      </div>
      <p role="status" className="px-5 text-sm">{mensaje}</p>
    </header>

    <section aria-label="Mapa y datos de la ruta" className="ticket space-y-4 p-3 sm:p-5">
      <div className="isolate h-80 overflow-hidden rounded-field sm:h-[28rem]"><MapaRuta route={ruta} /></div>
      <DatosRuta datos={[
        { titulo: "Distancia", valor: distancia(medida?.km ?? ruta.km, unidades), icono: "distancia" },
        { titulo: "Subida", valor: subida == null ? undefined : `+${numero(subida)} m`, icono: "subida" },
        { titulo: "Bajada", valor: medida ? `−${numero(medida.desnivelM)} m` : undefined, icono: "subida" },
        { titulo: "Tiempo andando", valor: tiempo === undefined ? undefined : `${Math.floor(tiempo / 60)} h ${tiempo % 60} min`, icono: "tiempo" },
        { titulo: "Altura máxima", valor: altura === undefined ? undefined : `${numero(altura)} m`, icono: "rutas" },
        { titulo: "Dificultad", valor: ruta.difficulty ? DIFFICULTY_LABEL[ruta.difficulty] : undefined, icono: "info" },
      ]} />
      <PerfilSubida perfil={medida?.perfil} />
      <p className="text-sm text-ink-soft">
        {medida ? "Distancia, desnivel y tiempo calculados por PEAK sobre el recorrido (aproximados)." : "Esta ruta aún no está medida por PEAK: faltan bajada, tiempo y perfil."}
        {!ruta.difficulty && " Dificultad: no disponible."}
      </p>
    </section>

    {tieneTrack && <div className="flex flex-wrap gap-3">
      <Link href={`/rutas/${id}/seguir`} className="btn btn-primary">Empezar ruta</Link>
      <Link prefetch={false} href={`/planificar?ruta=${id}`} className="btn btn-outline">Planificar</Link>
      <Link prefetch={false} href={`/actividad/navegar?ruta=${id}`} className="btn btn-outline">Navegación (demo)</Link>
      <button className="btn btn-outline" onClick={() => {
        const url = URL.createObjectURL(new Blob([generarGpx(ruta)], { type: "application/gpx+xml" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `peak-${id}.gpx`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>{medida && !medida.circular ? "Descargar GPX (solo ida)" : "Descargar GPX"}</button>
    </div>}

    {medida && <Preparacion id={id} />}

    <PreguntarPepe preguntas={[
      `Háblame de la ruta ${ruta.name}${ruta.province ? `, en ${ruta.province}` : ""}: ${numero(medida?.km ?? ruta.km)} km${subida == null ? "" : ` y ${numero(subida)} m de subida`}. ¿Qué me recomiendas?`,
      `¿Qué meto en la mochila para ${ruta.name}?`,
    ]} />

    {tieneTrack && <section className="ticket space-y-3 p-4">
      <h2 className="text-2xl">Recorrido animado</h2>
      <button type="button" className="chip" onClick={() => setAnimacion((i) => i + 1)}>Dibujar el recorrido</button>
      <div className="h-52 rounded-field bg-mint sm:h-64"><TrackShape key={animacion} track={ruta.track} animar={animacion > 0} /></div>
    </section>}

    <section className="space-y-3">
      <h2 className="text-2xl">Fotos de la zona</h2>
      {errorFotos ? <p>No hemos podido traer las fotos de Wikimedia Commons.</p> :
        fotos?.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fotos.slice(0, 6).map((foto) => <FotoConCredito key={foto.url} foto={foto} />)}
        </div> : <p>{fotos || (!inicio && !ruta.track[0]?.[0]) ? "Aún no hay fotos de la zona." : "Buscando fotos de la zona…"}</p>}
    </section>

    <section className="ticket space-y-3 p-4">
      <h2 className="text-2xl">Lo que te diría Tío Pepe</h2>
      {ruta.tips.length ? <ul className="list-disc space-y-2 pl-5">{ruta.tips.map((t, i) => <li key={i}>{t}</li>)}</ul> : <p>Aún no hay consejos para esta ruta.</p>}
      <p className="rounded-field bg-gold-wash p-3">{id.startsWith("osm-") ? "Es una ruta de OpenStreetMap que el equipo aún no ha revisado. " :
        ruta.verified === false ? "El equipo aún no ha revisado esta ruta. " : ""}
        Distancia, subida y tiempos son aproximados. Antes de salir mira los avisos de AEMET y si hay prohibiciones por riesgo de incendio.
      </p>
      {ruta.attribution && <p className="text-sm text-ink-soft">{ruta.attribution}</p>}
    </section>
  </article>;
}
