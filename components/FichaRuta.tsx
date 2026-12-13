"use client";

import Link from "next/link";
import { portadaDe } from "@/lib/portadas";
import { useRef, useState } from "react";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Preparacion } from "./explorar/Preparacion";
import { PreguntarPepe } from "./explorar/PreguntarPepe";
import { generarGpx } from "@/lib/peak/gpx";
import { DIFFICULTY_LABEL } from "@/lib/peak/types";
import { DatosRuta } from "./DatosRuta";
import { Foto } from "./ui/Foto";
import { Segmentos } from "./ui/Segmentos";
import { Favorita } from "./Favorita";
import { FotoConCredito, useFotos } from "./FotosZona";
import { LaHeHecho } from "./LaHeHecho";
import { Icono, type NombreIcono } from "./iconos";
import { ConsejosPepe } from "./ConsejosPepe";
import { usePrevision } from "./usePrevision";
import { equipoDeRuta } from "@/lib/consejos";
import { MapaRuta } from "./MapaRuta";
import { PerfilSubida } from "./PerfilSubida";
import { TrackShape } from "./TrackShape";
import { useRuta } from "./useRuta";

const numero = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
const PESTANAS = [["resumen", "Resumen"], ["recorrido", "Recorrido"], ["perfil", "Perfil"], ["fotos", "Fotos"], ["consejos", "Consejos"]] as const;
type Pestana = (typeof PESTANAS)[number][0];

export function FichaRuta({ id }: { id: string }) {
  const { ruta, medida, cargandoMedida, error, reintentar } = useRuta(id);
  const inicio = medida?.inicio;
  const { fotos, error: errorFotos } = useFotos(ruta && !cargandoMedida ? (inicio ? [inicio.lat, inicio.lon] : ruta.track.find((tramo) => tramo.length > 0)?.[0]) : undefined);
  const [animacion, setAnimacion] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [pestana, setPestana] = useState<Pestana>("resumen");
  const paneles = useRef<HTMLDivElement>(null);
  const { preferencias: { unidades } } = usePreferencias();
  // El día elegido vale para el resumen y para los consejos.
  const prevision = usePrevision(id);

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
  const coordenada = inicio ? [inicio.lat, inicio.lon] as [number, number] : ruta.track.find((tramo) => tramo.length > 0)?.[0];
  const sinSenal = "Sin dato";

  // Cuatro cifras en fila, como en la ficha de las capturas. Sin dificultad, va la altura máxima.
  const cifras: [string, string, NombreIcono][] = [
    ["Distancia", distancia(medida?.km ?? ruta.km, unidades), "distancia"],
    ["Subida", subida == null ? sinSenal : `+${numero(subida)} m`, "subida"],
    ["Tiempo", tiempo === undefined ? sinSenal : `${Math.floor(tiempo / 60)} h ${tiempo % 60} min`, "tiempo"],
    ruta.difficulty ? ["Dificultad", DIFFICULTY_LABEL[ruta.difficulty], "info"] : ["Altura máx.", altura === undefined ? sinSenal : `${numero(altura)} m`, "rutas"],
  ];

  const datosConsejo = { id, zona: ruta.province ?? "", km: medida?.km ?? ruta.km, desnivelM: medida?.desnivelM, duracionMin: medida?.duracionMin, altitudMaxM: medida?.altitudMaxM, circular: medida?.circular, variosDias: ruta.multiDay };

  function descargar() {
    const url = URL.createObjectURL(new Blob([generarGpx(ruta!)], { type: "application/gpx+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `peak-${id}.gpx`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function ver(destino: Pestana) {
    setPestana(destino);
    paneles.current?.scrollIntoView({ block: "start" });
  }

  const aviso = <p className="rounded-field bg-gold-wash p-3 text-sm">{id.startsWith("osm-") ? "Es una ruta de OpenStreetMap que el equipo aún no ha revisado. " :
    ruta.verified === false ? "El equipo aún no ha revisado esta ruta. " : ""}
    Distancia, subida y tiempos son aproximados. Antes de salir mira los avisos de AEMET y si hay prohibiciones por riesgo de incendio.
  </p>;

  return <article className="mx-auto max-w-4xl space-y-4 px-4 py-4 sm:py-8">
    <header className="relative overflow-hidden rounded-card shadow-card">
      <Foto ruta={id} zona={ruta.province ?? undefined} coordenada={coordenada} alt="Paisaje de la zona" credito className="h-[21rem] sm:h-[27rem]" />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 pb-10 text-white sm:p-6 sm:pb-10">
        {ruta.province && <p className="text-sm font-bold">{ruta.province}</p>}
        <h1 className="text-2xl text-white [overflow-wrap:anywhere] sm:text-4xl">{ruta.name}</h1>
        <p className="mt-1 text-sm">{medida ? `${medida.circular ? "Ruta circular" : "Ida y vuelta por el mismo camino"} · ` : ""}{portadaDe(id) ? "Foto orientativa" : "Foto de la zona"}, puede no ser del sendero</p>
      </div>
      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <Link href="/rutas" className="icon-btn" aria-label="Volver a rutas"><Icono nombre="volver" /></Link>
        <div className="flex gap-2">
          <Favorita id={id} nombre={ruta.name} />
          <button type="button" className="icon-btn" aria-label="Compartir ruta" onClick={() => void compartir()}><Icono nombre="compartir" /></button>
        </div>
      </div>
    </header>
    <p role="status" className="text-sm empty:hidden">{mensaje}</p>

    {/* En el móvil las cinco pestañas tienen que verse a la vez. */}
    <div ref={paneles} className="scroll-mt-24 max-sm:[&>div]:w-full max-sm:[&>div]:gap-0 max-sm:[&_button]:min-w-0 max-sm:[&_button]:flex-auto max-sm:[&_button]:px-1.5 max-sm:[&_button]:text-[0.8rem]">
      <Segmentos titulo="Apartados de la ruta" opciones={PESTANAS} valor={pestana} elegir={setPestana} />
    </div>

    {/* Resumen y consejos solo se esconden: así no se pierde la previsión ni la conversación abierta. */}
    <div hidden={pestana !== "resumen"} className="space-y-4">
      <dl className="grid grid-cols-4 gap-2">
        {cifras.map(([nombre, valor, icono]) => <div key={nombre} className="min-w-0 rounded-field border border-line bg-card/70 p-2 sm:p-3">
          <dt className="flex items-center gap-1 text-xs text-ink-soft sm:text-sm"><span className="hidden sm:inline"><Icono nombre={icono} /></span>{nombre}</dt>
          <dd className="mt-1 text-sm font-extrabold tabular-nums sm:text-lg">{valor}</dd>
        </div>)}
      </dl>
      <p className="text-sm text-ink-soft">
        {medida ? "Distancia, desnivel y tiempo calculados por PEAK sobre el recorrido (aproximados)." : "Esta ruta aún no está medida por PEAK: faltan bajada, tiempo y perfil."}
        {!ruta.difficulty && " Dificultad: no disponible."}
      </p>
      {tieneTrack && <div className="flex flex-wrap gap-2">
        <Link href={`/rutas/${id}/seguir`} className="btn btn-primary">Empezar ruta</Link>
        <Link prefetch={false} href={`/planificar?ruta=${id}`} className="btn btn-outline">Planificar</Link>
      </div>}
      {tieneTrack && <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => ver("recorrido")} className="ticket h-32 cursor-pointer p-2 sm:h-40">
          <span className="block h-[calc(100%-1.5rem)]"><TrackShape track={ruta.track} /></span>
          <span className="block text-sm font-bold">Ver recorrido</span>
        </button>
        <button type="button" onClick={() => ver("fotos")} className="relative h-32 cursor-pointer overflow-hidden rounded-card sm:h-40">
          <Foto ruta={id} zona={ruta.province ?? undefined} coordenada={coordenada} mini className="size-full" />
          <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-sm font-bold text-white">Ver fotos</span>
        </button>
      </div>}
      <LaHeHecho ruta={{ ruta: id, nombre: ruta.name, zona: ruta.province ?? "", km: medida?.km ?? ruta.km, desnivelM: subida ?? 0 }} />
      {!cargandoMedida && (medida || tieneTrack) && <Preparacion id={id} resumen={{
        prevision, verDetalle: () => ver("consejos"),
        imprescindibles: equipoDeRuta(datosConsejo, prevision.datos?.equipo).filter((p) => p.prioridad === "imprescindible").map((p) => p.nombre),
      }} />}
      {aviso}
    </div>

    {pestana === "recorrido" && <div className="space-y-4">
      <div className="isolate h-96 overflow-hidden rounded-card sm:h-[30rem]"><MapaRuta route={ruta} /></div>
      {tieneTrack && <>
        <div className="flex flex-wrap gap-2">
          <Link href={`/rutas/${id}/seguir`} className="btn btn-primary">Empezar ruta</Link>
          <Link prefetch={false} href={`/actividad/navegar?ruta=${id}`} className="btn btn-outline">Navegación (demo)</Link>
        </div>
        <section className="ticket space-y-3 p-4">
          <h2 className="text-xl">Recorrido animado</h2>
          <button type="button" className="chip" onClick={() => setAnimacion((i) => i + 1)}>Dibujar el recorrido</button>
          <div className="h-52 rounded-field bg-mint sm:h-64"><TrackShape key={animacion} track={ruta.track} animar={animacion > 0} /></div>
        </section>
      </>}
    </div>}

    {pestana === "perfil" && <div className="space-y-4">
      {medida?.perfil ? <PerfilSubida perfil={medida.perfil} /> : <p className="ticket p-5">{cargandoMedida ? "Cargando el perfil…" : "PEAK aún no ha medido el perfil de esta ruta."}</p>}
      <DatosRuta datos={[
        { titulo: "Subida", valor: subida == null ? undefined : `+${numero(subida)} m`, icono: "subida" },
        { titulo: "Bajada", valor: medida ? `−${numero(medida.desnivelM)} m` : undefined, icono: "subida" },
        { titulo: "Altura máxima", valor: altura === undefined ? undefined : `${numero(altura)} m`, icono: "rutas" },
      ]} />
    </div>}

    {pestana === "fotos" && (errorFotos ? <p className="ticket p-5">No hemos podido traer las fotos de Wikimedia Commons.</p> :
      fotos?.length ? <div className="grid gap-3 sm:grid-cols-2">
        {fotos.slice(0, 6).map((foto) => <FotoConCredito key={foto.url} foto={foto} />)}
      </div> : <p className="ticket p-5">{fotos || !coordenada ? "Aún no hay fotos de la zona." : "Buscando fotos de la zona…"}</p>)}

    <div hidden={pestana !== "consejos"} className="space-y-4">
      <ConsejosPepe delEquipo={ruta.tips} ruta={datosConsejo} prevision={prevision} />
      {aviso}
      <PreguntarPepe preguntas={[
        `Háblame de la ruta ${ruta.name}${ruta.province ? `, en ${ruta.province}` : ""}: ${numero(medida?.km ?? ruta.km)} km${subida == null ? "" : ` y ${numero(subida)} m de subida`}. ¿Qué me recomiendas?`,
        `¿Qué meto en la mochila para ${ruta.name}?`,
      ]} />
    </div>

    {ruta.attribution && <p className="text-sm text-ink-soft">{ruta.attribution}</p>}

    {tieneTrack && <div className="grid grid-cols-2 gap-3">
      <button type="button" className="btn btn-primary" onClick={descargar}><Icono nombre="descarga" />{medida && !medida.circular ? "GPX (solo ida)" : "Descargar GPX"}</button>
      <button type="button" className="btn btn-outline" onClick={() => ver("recorrido")}><Icono nombre="rutas" />Mapa</button>
    </div>}
  </article>;
}
