"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isCircular, totalDistance, unirRecorrido } from "@/lib/geo";
import { getRoute } from "@/lib/peak/api";
import { DIFFICULTY_LABEL, type RouteDetail, type RouteSummary } from "@/lib/peak/types";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Favorita } from "./Favorita";
import { useFotos } from "./FotosZona";
import type { RutaCatalogo } from "@/lib/para-ti";
import { portadaDe } from "@/lib/portadas";
import { Foto } from "./ui/Foto";
import { Icono } from "./iconos";
import { TrackShape } from "./TrackShape";

/** True si el recorrido acaba lejos de donde empieza: los km son de un solo sentido. */
function soloIda({ track, circular }: RouteDetail) {
  if (circular !== undefined) return !circular;
  const linea = unirRecorrido(track.map((tramo) => tramo.map(([lat, lon]) => ({ lat, lon }))));
  return linea !== null && !isCircular(linea, totalDistance(linea));
}

export function RouteCard({ ruta, activa, seleccionar, aKm, medida }: { /** Cifras medidas por PEAK, si las hay: mandan sobre el recorrido en directo. */ medida?: RutaCatalogo; ruta: RouteSummary; activa?: boolean; seleccionar?: () => void; /** Distancia en línea recta hasta la salida. */ aKm?: number }) {
  const { preferencias: { unidades } } = usePreferencias();
  const ref = useRef<HTMLElement>(null);
  const [detalle, setDetalle] = useState<RouteDetail>();
  useEffect(() => {
    if (!ref.current) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      void getRoute(ruta.id, controller.signal).then(setDetalle).catch(() => undefined);
    }, { rootMargin: "200px" });
    observer.observe(ref.current);
    return () => { observer.disconnect(); controller.abort(); };
  }, [ruta.id]);
  const datos = detalle?.id === ruta.id ? detalle : ruta;
  const { fotos } = useFotos(detalle?.id === ruta.id ? detalle.track[0]?.[0] : undefined);
  const [rota, setRota] = useState(false);
  // Rutas vecinas comparten fotos: cada una toma una distinta según su identificador.
  const elegida = [...ruta.id].reduce((suma, c) => suma + c.charCodeAt(0), 0);
  const propia = portadaDe(ruta.id);
  const foto = propia || rota || !fotos?.length ? undefined : fotos[elegida % fotos.length];

  return <article ref={ref} className="lift flex h-full min-w-0 flex-col overflow-hidden rounded-card bg-card/55 shadow-card">
    <div className="relative grid h-64 shrink-0 place-items-center overflow-hidden rounded-card bg-house text-mint">
      {foto ? <Image src={foto.url} alt="Paisaje de la zona" fill unoptimized referrerPolicy="no-referrer" className="object-cover" onError={() => setRota(true)} />
        : <Foto ruta={ruta.id} zona={ruta.province ?? undefined} className="!absolute inset-0 size-full" />}
      {propia && <a href={propia.archivo} className="absolute inset-x-0 bottom-12 flex min-h-11 items-center bg-black/70 px-3 py-1 text-xs leading-snug text-white underline [overflow-wrap:anywhere]">Foto orientativa: {propia.autor} · {propia.licencia}</a>}
      {foto && <a href={foto.archivo} className="absolute inset-x-0 bottom-12 flex min-h-11 items-center bg-black/70 px-3 py-1 text-xs leading-snug text-white underline [overflow-wrap:anywhere]">Foto de la zona: {foto.autor} · {foto.licencia}</a>}
      <div className="absolute inset-x-3 top-3 flex justify-between gap-2">
        <Favorita id={ruta.id} nombre={ruta.name} />
        <Link href={`/rutas/${ruta.id}`} aria-label={`Ver ficha de ${ruta.name}`} className="icon-btn"><Icono nombre="flecha" /></Link>
      </div>
    </div>
    <div className="velo relative mx-2 -mt-12 mb-2 flex flex-1 items-start gap-2 p-3">
      <div className="min-w-0 flex-1">
        <h3 className="text-lg [overflow-wrap:anywhere]"><Link href={`/rutas/${ruta.id}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{ruta.name}</Link></h3>
        {ruta.province && <p className="text-sm text-ink-soft">{ruta.province}</p>}
        <ul className="mt-2 flex flex-wrap gap-1 text-xs font-bold">
          {[aKm !== undefined && `A ${distancia(aKm, unidades)} de ti`, Number.isFinite(datos.km) && `${distancia(medida?.km ?? datos.km, unidades)}${!medida && detalle?.id === ruta.id && soloIda(detalle) ? " (solo ida)" : ""}`, (medida?.desnivelM ?? datos.elevationGain) !== null && `+${medida?.desnivelM ?? datos.elevationGain} m`,
            datos.difficulty && DIFFICULTY_LABEL[datos.difficulty], ruta.multiDay && "varios días"].filter(Boolean).map((dato) =>
            <li key={String(dato)} className="rounded-pill bg-mint px-2 py-1">{dato}</li>)}
        </ul>
        {seleccionar && <button type="button" className="chip mt-3 text-sm" aria-pressed={activa} onClick={seleccionar}>Ver en el mapa</button>}
      </div>
      {detalle?.id === ruta.id && detalle.track.some((tramo) => tramo.length > 1) &&
        <div className="size-12 shrink-0 rounded-field bg-mint"><TrackShape track={detalle.track} /></div>}
    </div>
  </article>;
}
