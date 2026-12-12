"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { CLAVE_DEMOS_ACTIVAS } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";
import { recomendar, type Recomendacion, type RutaCatalogo } from "@/lib/para-ti";
import { ZONAS } from "@/lib/peak/entender";
import { useFavoritas } from "@/lib/peak/favoritas";
import { usePlanes } from "@/lib/planes";
import { usePreferencias } from "@/lib/preferencias";
import { field } from "./AuthForm";
import { Icono } from "./iconos";
import { TarjetaRuta } from "./RouteCarousel";

const ESTRECHA = "(width < 40rem)";
function alCambiar(avisar: () => void) {
  const consulta = matchMedia(ESTRECHA);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

/** En móvil las tarjetas van apiladas: una delante y las vecinas asomando. Se pasan deslizando o con las flechas. */
function Mazo({ lista }: { lista: Recomendacion[] }) {
  const [activa, setActiva] = useState(0);
  const inicio = useRef<number | null>(null);
  const deslizado = useRef(false);
  const ir = (n: number) => setActiva(Math.max(0, Math.min(lista.length - 1, n)));

  return <>
    <ul className="grid touch-pan-y overflow-x-clip"
      onPointerDown={(e) => { inicio.current = e.clientX; deslizado.current = false; }}
      onPointerUp={(e) => {
        const dx = inicio.current === null ? 0 : e.clientX - inicio.current;
        inicio.current = null;
        if (Math.abs(dx) > 40) { deslizado.current = true; ir(activa + (dx < 0 ? 1 : -1)); }
      }}
      onPointerCancel={() => { inicio.current = null; }}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => { if (deslizado.current) { e.preventDefault(); e.stopPropagation(); deslizado.current = false; } }}>
      {lista.map(({ ruta, motivos }, n) => {
        const d = n - activa;
        return <li key={ruta.id} onClick={d ? () => ir(n) : undefined}
          className={`col-start-1 row-start-1 mx-auto w-[86%] min-w-0 transition-[transform,opacity] ${d === 0 ? "z-30" : Math.abs(d) === 1 ? `z-20 scale-[.9] opacity-80 ${d < 0 ? "-translate-x-[11%]" : "translate-x-[11%]"}` : "invisible z-10"}`}>
          <TarjetaRuta ruta={ruta} motivo={motivos.join(" · ")} fotoDeZona={primeraDeSuZona(lista, n)} inerte={d !== 0} />
        </li>;
      })}
    </ul>
    <div className="mt-2 flex items-center justify-center gap-3">
      <button type="button" className="icon-btn" aria-label="Ruta anterior" disabled={activa === 0} onClick={() => ir(activa - 1)}><Icono nombre="volver" /></button>
      <p role="status" className="text-sm text-ink-soft">{activa + 1} de {lista.length}</p>
      <button type="button" className="icon-btn" aria-label="Ruta siguiente" disabled={activa === lista.length - 1} onClick={() => ir(activa + 1)}><Icono nombre="flecha" /></button>
    </div>
  </>;
}

/** Dos rutas de la misma sierra no repiten foto: la segunda busca una de su salida. */
const primeraDeSuZona = (lista: Recomendacion[], n: number) => lista.findIndex((o) => o.ruta.zona === lista[n]!.ruta.zona) === n;

/** Portada: recomendaciones, atajos, buscador y zonas. */
export function ParaTi({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const { preferencias, listo } = usePreferencias();
  const [planes] = usePlanes();
  const [demos] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  const favoritas = useFavoritas();
  const estrecha = useSyncExternalStore(alCambiar, () => matchMedia(ESTRECHA).matches, () => false);
  const { personal, lista } = recomendar(catalogo, preferencias, 6);
  const clave = lista.map(({ ruta }) => ruta.id).join();
  const plan = planes[0];

  return <div className="mx-auto max-w-6xl space-y-6 px-4 pb-8">
    <section aria-labelledby="para-ti">
      <div className="flex items-center gap-3">
        <h2 id="para-ti" className="mr-auto text-xl">{personal ? "Para ti" : "Para empezar"}</h2>
        <Link prefetch={false} href="/rutas" className="inline-flex min-h-11 items-center text-sm font-bold text-brand">Ver todas</Link>
      </div>
      <p className="sr-only">{personal ? "Según lo que me has contado. Calculado aquí, con reglas sencillas." : "Recomendaciones generales de varias sierras."}</p>
      {estrecha ? <Mazo key={clave} lista={lista} />
        : <ul key={clave} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto p-1 pb-3 [scrollbar-width:none]">
          {lista.map(({ ruta, motivos }, n) => <li key={ruta.id} className="w-[calc((100%-1.5rem)/3)] min-w-64 shrink-0 snap-start">
            <TarjetaRuta ruta={ruta} motivo={motivos.join(" · ")} fotoDeZona={primeraDeSuZona(lista, n)} />
          </li>)}
        </ul>}
      {personal && <Link prefetch={false} href="/perfil" className="inline-flex min-h-11 items-center text-sm font-bold text-brand underline underline-offset-4">Cambiar mis gustos</Link>}
    </section>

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
      {demos && <Link prefetch={false} href="/perfil#actividad" className="chip">Mi actividad (demo)</Link>}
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
