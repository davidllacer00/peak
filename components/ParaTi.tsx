"use client";

import Link from "next/link";
import { CLAVE_DEMOS_ACTIVAS } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";
import { recomendar, type RutaCatalogo } from "@/lib/para-ti";
import { ZONAS } from "@/lib/peak/entender";
import { useFavoritas } from "@/lib/peak/favoritas";
import { usePlanes } from "@/lib/planes";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Topo } from "./art";
import { field } from "./AuthForm";
import { Icono } from "./iconos";

/** Portada: recomendaciones, buscador, atajos y zonas. */
export function ParaTi({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const { preferencias, listo } = usePreferencias();
  const [planes] = usePlanes();
  const [demos] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  const favoritas = useFavoritas();
  const { personal, lista } = recomendar(catalogo, preferencias);
  const plan = planes[0];
  const [primera, ...resto] = lista;

  return <div className="mx-auto max-w-6xl space-y-8 px-4 pb-8">
    {listo && !preferencias.completado && <div className="ticket flex flex-wrap items-center gap-3 p-4">
      <p className="min-w-0 flex-1"><strong>¿Primera vez?</strong> Cuéntame cómo andas y te recomiendo mejor. Son cuatro preguntas.</p>
      <Link prefetch={false} href="/bienvenida" className="btn btn-primary">Empezar</Link>
    </div>}

    <form action="/rutas" role="search" className="flex gap-2">
      <label htmlFor="buscar-rutas" className="sr-only">Buscar rutas</label>
      <input id="buscar-rutas" type="search" name="q" className={`${field} !mt-0 min-w-0 flex-1`} placeholder="Busca una sierra o un código: Calderona, PR-CV 79…" />
      <button type="submit" className="btn btn-outline">Buscar</button>
      <Link prefetch={false} href="/rutas" className="icon-btn shrink-0" aria-label="Filtros y mapa"><Icono nombre="ajustes" /></Link>
    </form>

    <section aria-labelledby="para-ti" className="space-y-4">
      <div>
        <h2 id="para-ti" className="text-3xl">{personal ? `Para ti${preferencias.nombre.trim() ? `, ${preferencias.nombre.trim()}` : ""}` : "Para empezar"}</h2>
        <p className="text-ink-soft">{personal ? "Según lo que me has contado. Calculado aquí, con reglas sencillas." : "Recomendaciones generales: una ruta asequible de varias sierras."}</p>
        {personal && <Link prefetch={false} href="/perfil" className="inline-flex min-h-11 items-center text-sm font-bold text-brand underline underline-offset-4">Cambiar mis gustos</Link>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {primera && <Link prefetch={false} href={`/rutas/${primera.ruta.id}`} className="lift relative isolate flex min-h-64 min-w-0 flex-col justify-end overflow-hidden rounded-panel bg-house p-6 text-on-dark shadow-card">
          <Topo className="absolute inset-0 -z-10 size-full opacity-40" />
          <span className="text-sm font-bold text-mint">{primera.ruta.zona}</span>
          <span className="mt-1 text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{primera.ruta.nombre}</span>
          <span className="mt-2">{distancia(primera.ruta.km, preferencias.unidades)} · +{primera.ruta.desnivelM} m · {Math.floor(primera.ruta.duracionMin / 60)} h {String(primera.ruta.duracionMin % 60).padStart(2, "0")} min</span>
          <span className="mt-3 flex flex-wrap gap-2">{primera.motivos.map((m) => <span key={m} className="rounded-pill bg-white/15 px-3 py-1 text-sm">{m}</span>)}</span>
        </Link>}
        <ul className="min-w-0 space-y-3">{resto.map(({ ruta, motivos }) => <li key={ruta.id}>
          <Link prefetch={false} href={`/rutas/${ruta.id}`} className="ticket lift flex items-center gap-3 p-4">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{ruta.nombre}</span>
              <span className="block text-sm text-ink-soft">{ruta.zona} · {distancia(ruta.km, preferencias.unidades)} · +{ruta.desnivelM} m</span>
              <span className="block text-sm text-brand">{motivos.join(" · ")}</span>
            </span>
            <span className="icon-btn shrink-0" aria-hidden="true"><Icono nombre="flecha" /></span>
          </Link>
        </li>)}</ul>
      </div>
    </section>

    <section aria-label="Atajos" className="flex flex-wrap gap-2">
      {plan && <Link prefetch={false} href={`/planificar?plan=${encodeURIComponent(plan.id)}`} className="btn btn-primary">Seguir con «{plan.nombre.slice(0, 28)}»</Link>}
      <Link prefetch={false} href="/planificar" className="chip">Planificar salida</Link>
      <Link prefetch={false} href="/rutas?favoritas=1" className="chip">Favoritas ({favoritas.length})</Link>
      <Link prefetch={false} href="/comparar" className="chip">Comparar rutas</Link>
      <Link prefetch={false} href="/cuenta" className="chip">Mis viajes</Link>
      {demos && <Link prefetch={false} href="/actividad" className="chip">Mi actividad (demo)</Link>}
    </section>

    <section aria-labelledby="zonas" className="space-y-3">
      <h2 id="zonas" className="text-2xl">Descubre por zonas</h2>
      <ul className="flex flex-wrap gap-2">
        {ZONAS.filter((z) => catalogo.some((r) => r.zona === z.zona)).map((z) => <li key={z.zona}><Link prefetch={false} className="chip" href={`/rutas?q=${encodeURIComponent(z.zona)}`}>{z.zona} · {catalogo.filter((r) => r.zona === z.zona).length}</Link></li>)}
      </ul>
    </section>
  </div>;
}
