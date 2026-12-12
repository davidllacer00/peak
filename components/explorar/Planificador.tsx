"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { leerGpx, type GpxImportado } from "@/lib/gpx-importar";
import { esIdRuta } from "@/lib/peak/api";
import { generarGpx } from "@/lib/peak/gpx";
import { supabase } from "@/lib/peak/supabase";
import { createTrip, db } from "@/lib/peak/trips";
import { DIFFICULTY_LABEL } from "@/lib/peak/types";
import { usePlanes, type Plan } from "@/lib/planes";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import type { RutaCatalogo } from "@/lib/para-ti";
import { field } from "../AuthForm";
import { Segmentos } from "../ui/Segmentos";
import { MapaRuta } from "../MapaRuta";
import { PerfilSubida } from "../PerfilSubida";
import { useRuta } from "../useRuta";
import { Preparacion } from "./Preparacion";

const MODOS = [["dibujar", "Dibujar"], ["gpx", "Importar GPX"], ["pepe", "Con Tío Pepe"]] as const;
const duracion = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const bajar = (nombre: string, gpx: string) => {
  const url = URL.createObjectURL(new Blob([gpx], { type: "application/gpx+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60)}.gpx`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const Lienzo = ({ mapa, panel }: { mapa: React.ReactNode; panel: React.ReactNode }) =>
  <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_16rem]">
    <div className="isolate h-80 overflow-hidden rounded-card sm:h-[28rem]">{mapa}</div>
    <div className="ticket h-fit space-y-3 p-4">{panel}</div>
  </div>;

const Cifra = ({ titulo, valor }: { titulo: string; valor: string }) =>
  <div className="min-w-0 rounded-field border border-line bg-card/70 p-2">
    <dt className="text-xs text-ink-soft">{titulo}</dt>
    <dd className="font-extrabold tabular-nums">{valor}</dd>
  </div>;

function RutaElegida({ id, plan, puntos, marcar, guardar, bajoMapa, detalles }: {
  id: string; plan: Omit<Plan, "id">; puntos: [number, number][]; marcar: (p: [number, number]) => void;
  /** Botones de guardar, lo que va bajo el mapa y el formulario con los detalles. */
  guardar: React.ReactNode; bajoMapa: React.ReactNode; detalles: React.ReactNode;
}) {
  const { ruta, medida, error, reintentar } = useRuta(id);
  const { preferencias: { unidades } } = usePreferencias();
  const subida = medida?.desnivelM ?? ruta?.elevationGain;
  return <>
    <Lienzo mapa={<MapaRuta route={ruta ?? null} marcas={puntos} alPulsar={marcar} />} panel={<>
      {error ? <><p>No he podido abrir esa ruta.</p><button type="button" className="chip" onClick={reintentar}>Reintentar</button></>
        : !ruta ? <p role="status">Cargando la ruta…</p> : <dl className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <Cifra titulo="Longitud" valor={distancia(medida?.km ?? ruta.km, unidades)} />
          {subida != null && <Cifra titulo="Desnivel" valor={medida ? `+${medida.desnivelM} / −${medida.desnivelM} m` : `+${subida} m`} />}
          {medida && <Cifra titulo="Duración" valor={duracion(medida.duracionMin)} />}
          {medida && <Cifra titulo="Tipo" valor={medida.circular ? "Circular" : "Ida y vuelta"} />}
          {ruta.difficulty && <Cifra titulo="Dificultad" valor={DIFFICULTY_LABEL[ruta.difficulty]} />}
        </dl>}
      {guardar}
    </>} />
    {bajoMapa}
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {detalles}
      {ruta && <div className="min-w-0 space-y-4">
        <Preparacion key={`${id}-${plan.fecha}-${plan.hora}`} id={id} fechaInicial={plan.fecha} horaInicial={plan.hora} transporte={plan.transporte} />
        <PerfilSubida perfil={medida?.perfil} />
        <div className="flex flex-wrap gap-2">
          <Link className="chip" href={`/rutas/${id}`}>Ver la ficha</Link>
          <button type="button" className="chip" onClick={() => bajar(plan.nombre || ruta.name, generarGpx(ruta))}>{medida && !medida.circular ? "Exportar GPX (solo ida)" : "Exportar GPX"}</button>
          <Link className="chip" href={`/actividad/navegar?ruta=${id}`}>Navegación (demo)</Link>
        </div>
      </div>}
    </div>
  </>;
}

export function Planificador({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const params = useSearchParams();
  const [planes, fijarPlanes, listo] = usePlanes();
  const { preferencias } = usePreferencias();
  const inicial = params.get("ruta") ?? "";
  const [modoVista, setModoVista] = useState<(typeof MODOS)[number][0]>("dibujar");
  const [editando, setEditando] = useState<string>();
  const [rutaId, setRutaId] = useState(esIdRuta(inicial) ? inicial : "");
  const [nombre, setNombre] = useState("");
  const [fecha, setFecha] = useState(params.get("fecha") ?? "");
  // Tío Pepe enlaza con "hora=" vacía cuando no se la has dicho.
  const [hora, setHora] = useState(params.get("hora") || "09:00");
  const [transporte, setTransporte] = useState<Plan["transporte"] | "">("");
  const [nota, setNota] = useState("");
  const [puntos, setPuntos] = useState<[number, number][]>([]);
  const [importada, setImportada] = useState<GpxImportado>();
  const [aviso, setAviso] = useState("");
  const [conSesion, setConSesion] = useState(false);
  const [guardandoViaje, setGuardandoViaje] = useState(false);
  const [borrado, setBorrado] = useState<{ plan: Plan; sitio: number; abierto: boolean }>();
  const arriba = useRef<HTMLDivElement>(null);
  const pedido = params.get("plan");
  const [cargado, setCargado] = useState<string>();
  // Al venir de "Seguir con…" se abre el plan guardado, no un borrador nuevo.
  const delEnlace = listo && pedido !== cargado ? planes.find((p) => p.id === pedido) : undefined;
  if (delEnlace) {
    setCargado(delEnlace.id); setEditando(delEnlace.id); setRutaId(delEnlace.rutaId); setNombre(delEnlace.nombre); setFecha(delEnlace.fecha);
    setHora(delEnlace.hora); setTransporte(delEnlace.transporte); setNota(delEnlace.nota); setPuntos(delEnlace.puntos);
  }
  const elegida = catalogo.find((r) => r.id === rutaId);
  const modo = transporte || preferencias.transporte || "coche";
  const titulo = nombre.trim() || elegida?.nombre.split(" · ")[0] || "Mi salida";
  const borrador = { nombre: titulo, rutaId, fecha, hora, transporte: modo, nota, puntos };

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setConSesion(Boolean(s)));
    return () => data.subscription.unsubscribe();
  }, []);

  function guardar() {
    const id = editando ?? crypto.randomUUID();
    fijarPlanes((todos) => [{ id, ...borrador }, ...todos.filter((p) => p.id !== id)]);
    setEditando(id);
    setAviso("Planificación guardada en este navegador.");
  }

  function abrir(p: Plan) {
    setEditando(p.id); setRutaId(p.rutaId); setNombre(p.nombre); setFecha(p.fecha); setHora(p.hora);
    setTransporte(p.transporte); setNota(p.nota); setPuntos(p.puntos); setImportada(undefined); setAviso("");
    setModoVista("dibujar");
    arriba.current?.scrollIntoView({ block: "start" });
  }

  function nueva() {
    setEditando(undefined); setRutaId(""); setNombre(""); setFecha(""); setHora("09:00");
    setTransporte(""); setNota(""); setPuntos([]); setImportada(undefined); setAviso("");
  }

  function borrar(p: Plan) {
    setBorrado({ plan: p, sitio: planes.indexOf(p), abierto: editando === p.id });
    fijarPlanes((t) => t.filter((x) => x.id !== p.id));
    if (editando === p.id) setEditando(undefined);
  }

  function deshacer() {
    if (!borrado) return;
    fijarPlanes((t) => [...t.slice(0, borrado.sitio), borrado.plan, ...t.slice(borrado.sitio)]);
    // Si era el que tenías abierto, se sigue editando ese: si no, al guardar saldría duplicado.
    if (borrado.abierto && !editando) setEditando(borrado.plan.id);
    setBorrado(undefined);
  }

  async function comoViaje() {
    if (!elegida || guardandoViaje) return;
    setGuardandoViaje(true);
    setAviso("Guardando el viaje…");
    let creado = false;
    try {
      const id = await createTrip({ destination: elegida.zona.slice(0, 80), start: fecha || null, end: fecha || null, transport: modo, liters: 20 });
      creado = true;
      const { error } = await db().from("trip_items").insert([
        { trip_id: id, kind: "ruta", title: elegida.nombre.slice(0, 200) },
        ...(nota.trim() ? [{ trip_id: id, kind: "nota", title: nota.trim().slice(0, 200) }] : []),
      ]);
      if (error) throw error;
      setAviso("Viaje guardado en tu cuenta. Lo tienes en Mis viajes.");
    } catch {
      setAviso(creado ? "El viaje se ha creado, pero no he podido añadirle la ruta o la nota. Míralo en Mis viajes antes de volver a guardar." : "No he podido guardar el viaje en tu cuenta. Revisa la conexión.");
    } finally {
      setGuardandoViaje(false);
    }
  }

  async function importar(fichero: File | undefined) {
    if (!fichero) return;
    setAviso("");
    try {
      if (fichero.size > 5_000_000) throw new Error("El fichero pasa de 5 MB.");
      setImportada(leerGpx(await fichero.text()));
    } catch (e) {
      setImportada(undefined);
      setAviso(e instanceof Error ? e.message : "No he podido leer el fichero.");
    }
  }

  const guardarBotones = <div className="space-y-2">
    <button type="submit" form="plan" className="btn btn-primary w-full" disabled={!rutaId}>{editando ? "Guardar cambios" : "Guardar planificación"}</button>
    {editando && <button type="button" className="chip" onClick={nueva}>Nueva planificación</button>}
    {conSesion && <button type="button" className="btn btn-outline w-full" disabled={!elegida || guardandoViaje} onClick={() => void comoViaje()}>Guardar como viaje en mi cuenta</button>}
    <p role="status" className="text-sm empty:hidden">{aviso}</p>
  </div>;

  const marcasBajoMapa = <div className="text-sm text-ink-soft">
    <p>Toca el mapa para marcar salida del bus, fuente, almuerzo… (con teclado: mueve el mapa con las flechas y pulsa Intro). Son marcas sueltas: no las unimos con líneas porque no sabemos si hay camino.</p>
    {puntos.length > 0 && <ol className="mt-2 flex flex-wrap gap-2">{puntos.map((_, i) => <li key={i}>
      <button type="button" className="chip text-sm" onClick={() => setPuntos(puntos.filter((__, j) => j !== i))}>Quitar punto {i + 1}</button></li>)}</ol>}
  </div>;

  const detalles = <form id="plan" className="ticket min-w-0 space-y-4 p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
    <label className="block font-bold">Nombre de la salida<input className={field} value={nombre} maxLength={80} placeholder={titulo} onChange={(e) => setNombre(e.target.value)} /></label>
    <div className="grid grid-cols-2 gap-3">
      <label className="block min-w-0 font-bold">Día<input type="date" className={field} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <label className="block min-w-0 font-bold">Hora<input type="time" className={field} value={hora} onChange={(e) => setHora(e.target.value)} /></label>
    </div>
    <label className="block font-bold">Cómo vas
      <select className={field} value={modo} onChange={(e) => setTransporte(e.target.value as Plan["transporte"])}>
        <option value="coche">En coche</option><option value="transporte_publico">Transporte público</option>
      </select>
    </label>
    <label className="block font-bold">Nota<input className={field} value={nota} maxLength={200} placeholder="Quedamos en el parking…" onChange={(e) => setNota(e.target.value)} /></label>
  </form>;

  return <div ref={arriba} className="scroll-mt-24 space-y-4">
    <Segmentos titulo="Cómo planificar" opciones={MODOS} valor={modoVista} elegir={setModoVista} />

    {modoVista === "dibujar" && <>
      <label className="block max-w-xl font-bold">Ruta de partida
        <select className={field} value={rutaId} onChange={(e) => { setRutaId(e.target.value); setPuntos([]); }}>
          <option value="">Elige una ruta…</option>
          {rutaId && !elegida && <option value={rutaId}>Ruta elegida</option>}
          {[...new Set(catalogo.map((r) => r.zona))].map((z) => <optgroup key={z} label={z}>
            {catalogo.filter((r) => r.zona === z).map((r) => <option key={r.id} value={r.id}>{r.nombre} ({distancia(r.km, preferencias.unidades)})</option>)}
          </optgroup>)}
        </select>
      </label>
      {rutaId ? <RutaElegida key={rutaId} id={rutaId} plan={borrador} puntos={puntos} marcar={(p) => setPuntos((t) => t.length >= 20 ? t : [...t, p])}
        guardar={guardarBotones} bajoMapa={marcasBajoMapa} detalles={detalles} />
        : <>
          <Lienzo mapa={<MapaRuta route={null} />} panel={<><p>Elige una ruta de partida y aquí verás su longitud y su desnivel.</p>{guardarBotones}</>} />
          <div className="grid gap-4 lg:grid-cols-2">{detalles}</div>
        </>}
    </>}

    {modoVista === "gpx" && <>
      <div className="flex flex-wrap gap-2">
        <label className="btn btn-primary cursor-pointer">{importada ? "Elegir otro GPX" : "Elegir un fichero GPX"}
          <input type="file" accept=".gpx,application/gpx+xml" className="sr-only" onChange={(e) => { void importar(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {importada && <button type="button" className="chip" onClick={() => setImportada(undefined)}>Cerrar el GPX</button>}
      </div>
      <p role="status" className="empty:hidden">{aviso}</p>
      {importada && <Lienzo mapa={<MapaRuta route={{ id: "gpx", name: importada.nombre, km: importada.km, elevationGain: importada.subidaM ?? null, difficulty: null, province: null, track: importada.track, tips: [] }} />} panel={<>
        <h2 className="text-lg [overflow-wrap:anywhere]">{importada.nombre}</h2>
        <dl className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <Cifra titulo="Longitud (aprox.)" valor={distancia(importada.km, preferencias.unidades)} />
          <Cifra titulo="Desnivel (aprox.)" valor={importada.subidaM === undefined ? "No disponible" : `+${importada.subidaM} / −${importada.bajadaM} m`} />
        </dl>
      </>} />}
      <p className="text-sm text-ink-soft">El fichero se lee en tu navegador y no se sube a ningún sitio (para pintar el mapa sí se piden a OpenStreetMap las imágenes de esa zona). No se guarda con la planificación.</p>
    </>}

    {modoVista === "pepe" && <div className="ticket max-w-xl space-y-3 p-5">
      <p>Dile a Tío Pepe cuándo quieres salir y cuánto te apetece andar, y te propone rutas. Desde su propuesta puedes volver aquí con el día ya puesto.</p>
      <Link href="/#asesor" className="btn btn-primary">Hablar con Tío Pepe</Link>
    </div>}

    <section className="ticket space-y-3 p-4 sm:p-5" aria-labelledby="mis-planes">
      <h2 id="mis-planes" className="text-xl">Mis planificaciones</h2>
      {listo && planes.length === 0 && <p className="text-ink-soft">Todavía no has guardado ninguna.</p>}
      <ul className="space-y-2">{planes.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-field border border-line p-3">
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><strong>{p.nombre}</strong><span className="block text-sm text-ink-soft">{p.fecha ? new Date(`${p.fecha}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "Sin fecha"} · {p.hora}</span></span>
        <button type="button" className="chip text-sm" onClick={() => abrir(p)}>Abrir</button>
        <button type="button" className="chip text-sm" onClick={() => borrar(p)}>Borrar</button>
      </li>)}</ul>
      <p role="status" className="flex flex-wrap items-center gap-2 empty:hidden">{borrado && <>
        <span className="min-w-0 [overflow-wrap:anywhere]">Borrada «{borrado.plan.nombre}».</span>
        <button type="button" className="chip text-sm" onClick={deshacer}>Deshacer</button>
      </>}</p>
    </section>
  </div>;
}
