"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { INICIOS } from "@/lib/catalogo";
import type { RutaCatalogo } from "@/lib/para-ti";
import { getRoute } from "@/lib/peak/api";
import type { RouteDetail } from "@/lib/peak/types";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Favorita } from "./Favorita";
import { Icono } from "./iconos";
import { TrackShape } from "./TrackShape";
import { Foto } from "./ui/Foto";

/** Tarjeta de la portada: foto grande de la zona con el cuadro de datos y la forma del recorrido encima. */
export function TarjetaRuta({ ruta, motivo, fotoDeZona = true, inerte = false }: {
  ruta: RutaCatalogo; motivo?: string; fotoDeZona?: boolean; inerte?: boolean;
}) {
  const { preferencias } = usePreferencias();
  const ref = useRef<HTMLElement>(null);
  const [track, setTrack] = useState<RouteDetail["track"]>();

  // El recorrido solo se pide cuando la tarjeta está a la vista.
  useEffect(() => {
    if (!ref.current) return;
    const control = new AbortController();
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada?.isIntersecting) return;
      observador.disconnect();
      void getRoute(ruta.id, control.signal).then((d) => setTrack(d.track)).catch(() => undefined);
    }, { rootMargin: "100px" });
    observador.observe(ref.current);
    return () => { observador.disconnect(); control.abort(); };
  }, [ruta.id]);

  return <article ref={ref} inert={inerte} className="lift relative isolate h-[18rem] sm:h-[19rem] overflow-hidden rounded-card bg-house shadow-card">
    <div className="absolute inset-0">
      {/* El crédito va arriba para que no lo tape el cuadro de datos. */}
      <Foto zona={fotoDeZona ? ruta.zona : undefined} coordenada={INICIOS[ruta.id]} alt={`Foto de la zona: ${ruta.zona}`} credito
        className="size-full [&>a]:!top-16 [&>a]:!right-3 [&>a]:!bottom-auto" />
    </div>
    <Link prefetch={false} href={`/rutas/${ruta.id}`} aria-label={ruta.nombre} className="absolute inset-0 z-[1]" />
    <div className="absolute top-3 left-3 z-10"><Favorita id={ruta.id} nombre={ruta.nombre} /></div>
    <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-[2] grid size-11 place-items-center rounded-full bg-ink text-on-dark"><Icono nombre="flecha" /></span>
    <div className="velo pointer-events-none absolute inset-x-2 bottom-2 z-[2] flex items-center gap-2 p-3">
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-base leading-snug [overflow-wrap:anywhere]">{ruta.nombre}</h3>
        <p className="truncate text-sm text-ink-soft">{ruta.zona}</p>
        <p className="text-xs font-bold">{distancia(ruta.km, preferencias.unidades)} · +{ruta.desnivelM} m · {Math.floor(ruta.duracionMin / 60)} h {String(ruta.duracionMin % 60).padStart(2, "0")} min</p>
        {motivo && <p className="truncate text-xs text-brand">{motivo}</p>}
      </div>
      {track && track.some((tramo) => tramo.length > 1) && <div className="size-16 shrink-0 rounded-field bg-mint p-1"><TrackShape track={track} /></div>}
    </div>
  </article>;
}

export function RouteCarousel({ catalogo }: { catalogo: RutaCatalogo[] }) {
  return <section aria-labelledby="abrir-boca">
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="abrir-boca" className="text-3xl">Para ir abriendo boca</h2>
        <Link href="/rutas" className="chip">Ver todas</Link>
      </div>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto p-1 pb-4">
        {catalogo.map((ruta) => <li key={ruta.id} className="w-[min(18rem,85%)] shrink-0 snap-start"><TarjetaRuta ruta={ruta} /></li>)}
      </ul>
    </div>
  </section>;
}
