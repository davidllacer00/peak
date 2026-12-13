"use client";

/**
 * «Mis rutas»: tus favoritas y cuántas veces has completado cada una. Las veces salen de lo marcado con
 * «La he hecho»; mientras no haya nada marcado, de las actividades de ejemplo, y así se dice.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { INICIOS } from "@/lib/catalogo";
import { useHechas } from "@/lib/hechas";
import { GRABACIONES_INICIALES } from "@/lib/demo/actividad";
import { ACTIVIDADES } from "@/lib/demo/datos";
import { CLAVE_DEMOS_ACTIVAS, useDemo } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";
import type { RutaCatalogo } from "@/lib/para-ti";
import { getRoute } from "@/lib/peak/api";
import { useFavoritas } from "@/lib/peak/favoritas";
import { DIFFICULTY_LABEL, type RouteDetail } from "@/lib/peak/types";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Favorita } from "../Favorita";
import { DemoMarca } from "../ui/DemoMarca";
import { Fila } from "../ui/Fila";
import { Foto } from "../ui/Foto";

const corto = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const fila = "relative";
// El enlace cubre toda la fila; lo que va a la derecha queda por encima.
const enlace = "line-clamp-2 whitespace-normal leading-snug after:absolute after:inset-0 after:rounded-[1.25rem]";

export function MisRutas({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const favoritas = useFavoritas();
  const [demos] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  const [grabaciones] = useDemo("actividades", GRABACIONES_INICIALES);
  // En cuanto marcas una ruta como hecha, los ejemplos dejan de contar.
  const mias = useHechas();
  const ejemplos = demos && mias.length === 0;
  const veces = (id: string) => mias.length ? mias.filter((h) => h.ruta === id).length
    : ejemplos ? [...grabaciones, ...ACTIVIDADES].filter((a) => a.ruta.id === id).length : 0;
  const { preferencias: { unidades } } = usePreferencias();
  const [traidas, setTraidas] = useState<{ ids: readonly string[]; rutas: RouteDetail[] }>();
  const [intento, setIntento] = useState(0);
  const medidas = new Map(catalogo.map((r) => [r.id, r]));

  // Las medidas por PEAK ya se conocen; solo se piden las demás.
  const porPedir = favoritas.filter((id) => !catalogo.some((r) => r.id === id));
  const clave = porPedir.join(",");
  useEffect(() => {
    if (!clave) return;
    const controller = new AbortController();
    const ids = clave.split(",");
    void Promise.allSettled(ids.map((id) => getRoute(id, controller.signal))).then((res) => {
      if (!controller.signal.aborted) setTraidas({ ids, rutas: res.flatMap((r) => r.status === "fulfilled" ? [r.value] : []) });
    });
    return () => controller.abort();
  }, [clave, intento]);

  const cargando = porPedir.some((id) => !traidas?.ids.includes(id));
  const fallo = !cargando && porPedir.some((id) => !traidas?.rutas.some((r) => r.id === id));

  const filas = favoritas.flatMap((id) => {
    const m = medidas.get(id);
    if (m) return [{ id, nombre: m.nombre, zona: m.zona, detalle: [corto(m.duracionMin), distancia(m.km, unidades), m.zona].join(" · ") }];
    const r = traidas?.rutas.find((x) => x.id === id);
    return r ? [{ id, nombre: r.name, zona: r.province ?? "", detalle: [distancia(r.km, unidades), r.difficulty && DIFFICULTY_LABEL[r.difficulty], r.province].filter(Boolean).join(" · ") }] : [];
  });

  return <div className="mx-auto max-w-3xl space-y-4 px-4 py-4 sm:py-8">
    <h1 className="text-3xl">Mis rutas</h1>
    {ejemplos && filas.some((r) => veces(r.id) > 0) && <DemoMarca>Las veces completadas son de ejemplo, no son tuyas</DemoMarca>}

    <div className="space-y-2" aria-live="polite">
      {cargando && <p>Buscando tus favoritas…</p>}
      {fallo && <div className="ticket p-5">
        <p>No he podido traer todas tus favoritas. Puede ser la cobertura o el servidor.</p>
        <button type="button" className="btn btn-outline mt-3" onClick={() => { setTraidas(undefined); setIntento((i) => i + 1); }}>Reintentar</button>
      </div>}
      {favoritas.length === 0 && <p className="ticket p-5">Aún no tienes favoritas. Toca el corazón de una ruta y la tendrás aquí. <Link className="underline" href="/rutas">Ver rutas</Link></p>}
      <ul className="space-y-2">{filas.map((r) => {
        const n = veces(r.id);
        return <li key={r.id}>
          <Fila className={fila} media={<Foto ruta={r.id} zona={r.zona} coordenada={INICIOS[r.id]} mini className="size-14 shrink-0 rounded-field" />}
            titulo={<Link prefetch={false} className={enlace} href={`/rutas/${r.id}`}>{r.nombre}</Link>}
            detalle={<>{r.detalle}{n > 0 && <span className="mt-0.5 block font-bold text-brand">✓ Completada · {n} {n === 1 ? "vez" : "veces"}</span>}</>}
            fin={<span className="relative z-10"><Favorita id={r.id} nombre={r.nombre} /></span>} />
        </li>;
      })}</ul>
    </div>
  </div>;
}
