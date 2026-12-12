"use client";

/** «Mis rutas»: lo que has guardado, tus favoritas y lo que hayas completado. Todo vive en este navegador. */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { RutaCatalogo } from "@/lib/para-ti";
import { getRoute } from "@/lib/peak/api";
import { useFavoritas } from "@/lib/peak/favoritas";
import { DIFFICULTY_LABEL, type RouteDetail } from "@/lib/peak/types";
import { usePlanes } from "@/lib/planes";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Favorita } from "../Favorita";
import { Fila } from "../ui/Fila";
import { Foto } from "../ui/Foto";
import { Segmentos } from "../ui/Segmentos";

const APARTADOS = [["guardadas", "Guardadas"], ["favoritas", "Favoritas"], ["completadas", "Completadas"]] as const;
type Apartado = (typeof APARTADOS)[number][0];
const corto = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const fila = "relative";
// El enlace cubre toda la fila; lo que va a la derecha queda por encima.
const enlace = "line-clamp-2 whitespace-normal leading-snug after:absolute after:inset-0 after:rounded-[1.25rem]";

export function MisRutas({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const [apartado, setApartado] = useState<Apartado>("favoritas");
  const favoritas = useFavoritas();
  const [planes, , listo] = usePlanes();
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
    <Segmentos titulo="Mis rutas" opciones={APARTADOS} valor={apartado} elegir={setApartado} />

    {apartado === "favoritas" && <div className="space-y-2" aria-live="polite">
      {cargando && <p>Buscando tus favoritas…</p>}
      {fallo && <div className="ticket p-5">
        <p>No he podido traer todas tus favoritas. Puede ser la cobertura o el servidor.</p>
        <button type="button" className="btn btn-outline mt-3" onClick={() => { setTraidas(undefined); setIntento((i) => i + 1); }}>Reintentar</button>
      </div>}
      {favoritas.length === 0 && <p className="ticket p-5">Aún no tienes favoritas. Toca el corazón de una ruta y la tendrás aquí. <Link className="underline" href="/rutas">Ver rutas</Link></p>}
      <ul className="space-y-2">{filas.map((r) => <li key={r.id}>
        <Fila className={fila} media={<Foto zona={r.zona} mini className="size-14 shrink-0 rounded-field" />}
          titulo={<Link prefetch={false} className={enlace} href={`/rutas/${r.id}`}>{r.nombre}</Link>} detalle={r.detalle}
          fin={<span className="relative z-10"><Favorita id={r.id} nombre={r.nombre} /></span>} />
      </li>)}</ul>
    </div>}

    {apartado === "guardadas" && <div className="space-y-2">
      {listo && planes.length === 0 && <p className="ticket p-5">Aún no has guardado ninguna salida. <Link className="underline" href="/planificar">Planifica una</Link></p>}
      <ul className="space-y-2">{planes.map((p) => {
        const m = medidas.get(p.rutaId);
        const dia = p.fecha ? new Date(`${p.fecha}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "Sin fecha";
        return <li key={p.id}>
          <Fila href={`/planificar?plan=${encodeURIComponent(p.id)}`} media={<Foto zona={m?.zona} mini className="size-14 shrink-0 rounded-field" />}
            titulo={p.nombre} detalle={[dia, p.hora, m && distancia(m.km, unidades)].filter(Boolean).join(" · ")} />
        </li>;
      })}</ul>
      {planes.length > 0 && <p className="text-sm text-ink-soft">Las salidas guardadas se quedan en este navegador.</p>}
    </div>}

    {apartado === "completadas" && <p className="ticket p-5">Aún no hay rutas completadas: PEAK todavía no guarda tus salidas reales. En <Link className="underline" href="/perfil#actividad">tu perfil</Link> puedes ver cómo quedará, con datos de ejemplo (demo).</p>}
  </div>;
}
