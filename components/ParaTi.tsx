"use client";

import Link from "next/link";
import { useState } from "react";
import { INICIOS } from "@/lib/catalogo";
import { CLAVE_DEMOS_ACTIVAS } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";
import { filtrar, recomendar, SIN_FILTROS, type Filtros, type RutaCatalogo } from "@/lib/para-ti";
import { ZONAS } from "@/lib/peak/entender";
import { useFavoritas } from "@/lib/peak/favoritas";
import { usePlanes } from "@/lib/planes";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { field } from "./AuthForm";
import { Favorita } from "./Favorita";
import { Icono } from "./iconos";
import { Foto } from "./ui/Foto";

const FILTROS: { clave: keyof Filtros; titulo: string; opciones: [string, string][] }[] = [
  // No hay dificultad revisada de las rutas: se filtra por el mismo "ritmo" que usa Tío Pepe.
  { clave: "ritmo", titulo: "Ritmo", opciones: [["tranquilo", "Tranquilo"], ["normal", "Normal"], ["fuerte", "Fuerte"]] },
  { clave: "distancia", titulo: "Distancia", opciones: [["corta", "Hasta 8 km"], ["media", "De 8 a 15 km"], ["larga", "Más de 15 km"]] },
  { clave: "desnivel", titulo: "Desnivel", opciones: [["poco", "Hasta 300 m"], ["medio", "De 300 a 800 m"], ["mucho", "Más de 800 m"]] },
  { clave: "tipo", titulo: "Tipo", opciones: [["circular", "Circular"], ["ida", "Ida y vuelta"]] },
];

/** Portada: filtros, carrusel de recomendaciones, atajos, buscador y zonas. */
export function ParaTi({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const { preferencias, listo } = usePreferencias();
  const [planes] = usePlanes();
  const [demos] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  const favoritas = useFavoritas();
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const filtrando = Object.values(filtros).some(Boolean);
  const { personal, lista } = recomendar(filtrar(catalogo, filtros), preferencias, 6, filtrando);
  const plan = planes[0];

  return <div className="mx-auto max-w-6xl space-y-6 px-4 pb-8">
    <div className="space-y-2">
      <div role="group" aria-label="Filtrar las recomendaciones" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
        {FILTROS.map(({ clave, titulo, opciones }) => <select key={clave} aria-label={titulo} value={filtros[clave]}
          onChange={(e) => setFiltros((f) => ({ ...f, [clave]: e.target.value }) as Filtros)}
          className={`chip shrink-0 !pr-8 text-sm ${filtros[clave] ? "!bg-accent !text-on-dark" : ""}`}>
          <option value="">{titulo}</option>
          {opciones.map(([v, texto]) => <option key={v} value={v}>{texto}</option>)}
        </select>)}
        {filtrando && <button type="button" className="chip shrink-0 text-sm" onClick={() => setFiltros(SIN_FILTROS)}>Quitar</button>}
      </div>

      <section aria-labelledby="para-ti">
        <div className="flex items-center gap-3">
          <h2 id="para-ti" className="mr-auto text-xl">{personal ? "Para ti" : "Para empezar"}</h2>
          <Link prefetch={false} href="/rutas" className="inline-flex min-h-11 items-center text-sm font-bold text-brand">Ver todas</Link>
        </div>
        <p className="sr-only">{personal ? "Según lo que me has contado. Calculado aquí, con reglas sencillas." : "Recomendaciones generales de varias sierras."}</p>
        {lista.length === 0 ? <p role="status" className="ticket p-5">No tengo ninguna ruta medida con esos filtros. Quita alguno.</p>
          : <ul key={lista.map(({ ruta }) => ruta.id).join()} className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
            {lista.map(({ ruta, motivos }, i) => <li key={ruta.id} className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/3)]">
              <article className="lift relative flex h-full flex-col overflow-hidden rounded-card bg-card shadow-card">
                {/* Dos rutas de la misma sierra no repiten foto: la segunda busca una de su salida. */}
                <Foto zona={lista.findIndex((o) => o.ruta.zona === ruta.zona) === i ? ruta.zona : undefined} coordenada={INICIOS[ruta.id]}
                  alt={`Foto de la zona: ${ruta.zona}`} credito className="h-56 shrink-0 sm:h-44" />
                <div className="absolute inset-x-3 top-3 z-10 flex justify-between">
                  <Favorita id={ruta.id} nombre={ruta.nombre} />
                  <span className="icon-btn pointer-events-none" aria-hidden="true"><Icono nombre="flecha" /></span>
                </div>
                <div className="p-3">
                  <h3 className="text-base leading-snug">
                    <Link prefetch={false} href={`/rutas/${ruta.id}`} className="line-clamp-2 [overflow-wrap:anywhere] after:absolute after:inset-0">{ruta.nombre}</Link>
                  </h3>
                  <p className="text-sm text-ink-soft">{ruta.zona} · {distancia(ruta.km, preferencias.unidades)} · +{ruta.desnivelM} m · {Math.floor(ruta.duracionMin / 60)} h {String(ruta.duracionMin % 60).padStart(2, "0")} min</p>
                  <p className="text-sm text-brand">{motivos.join(" · ")}</p>
                </div>
              </article>
            </li>)}
          </ul>}
        {personal && <Link prefetch={false} href="/perfil" className="inline-flex min-h-11 items-center text-sm font-bold text-brand underline underline-offset-4">Cambiar mis gustos</Link>}
      </section>
    </div>

    {listo && !preferencias.completado && <div className="ticket flex flex-wrap items-center gap-3 p-4">
      <p className="min-w-0 flex-1"><strong>¿Primera vez?</strong> Cuéntame cómo andas y te recomiendo mejor. Son cuatro preguntas.</p>
      <Link prefetch={false} href="/bienvenida" className="btn btn-primary">Empezar</Link>
    </div>}

    <section aria-label="Atajos" className="flex flex-wrap gap-2">
      {plan && <Link prefetch={false} href={`/planificar?plan=${encodeURIComponent(plan.id)}`} className="btn btn-primary">Seguir con «{plan.nombre.slice(0, 28)}»</Link>}
      <Link prefetch={false} href="/planificar" className="chip">Planificar salida</Link>
      <Link prefetch={false} href="/rutas?favoritas=1" className="chip">Favoritas ({favoritas.length})</Link>
      <Link prefetch={false} href="/comparar" className="chip">Comparar rutas</Link>
      <Link prefetch={false} href="/cuenta" className="chip">Mis viajes</Link>
      {demos && <Link prefetch={false} href="/actividad" className="chip">Mi actividad (demo)</Link>}
    </section>

    <form action="/rutas" role="search" className="flex gap-2">
      <label htmlFor="buscar-rutas" className="sr-only">Buscar rutas</label>
      <input id="buscar-rutas" type="search" name="q" className={`${field} !mt-0 min-w-0 flex-1`} placeholder="Busca una sierra o un código: Calderona, PR-CV 79…" />
      <button type="submit" className="btn btn-outline">Buscar</button>
      <Link prefetch={false} href="/rutas" className="icon-btn shrink-0" aria-label="Filtros y mapa"><Icono nombre="ajustes" /></Link>
    </form>

    <section aria-labelledby="zonas" className="space-y-3">
      <h2 id="zonas" className="text-2xl">Descubre por zonas</h2>
      <ul className="flex flex-wrap gap-2">
        {ZONAS.filter((z) => catalogo.some((r) => r.zona === z.zona)).map((z) => <li key={z.zona}><Link prefetch={false} className="chip" href={`/rutas?q=${encodeURIComponent(z.zona)}`}>{z.zona} · {catalogo.filter((r) => r.zona === z.zona).length}</Link></li>)}
      </ul>
    </section>
  </div>;
}
