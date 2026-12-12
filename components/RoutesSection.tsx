"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RouteCard } from "./RouteCard";
import dynamic from "next/dynamic";
import type { RutaCatalogo } from "@/lib/para-ti";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Favorita } from "./Favorita";
import { MisRutas } from "./explorar/MisRutas";
import { useEffect, useRef, useState } from "react";
import { haversine } from "@/lib/geo";
import { getRoute, getRoutes } from "@/lib/peak/api";
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty, type RouteDetail, type RouteSummary } from "@/lib/peak/types";

const RoutesMap = dynamic(() => import("./RoutesMap"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center">Desplegando el mapa…</p>,
});

const DISTANCES = [
  { label: "Cualquier distancia", min: 0, max: Infinity },
  { label: "Hasta 8 km", min: 0, max: 8 },
  { label: "De 8 a 15 km", min: 8, max: 15 },
  { label: "Más de 15 km", min: 15, max: Infinity },
];

type ListState = { status: "loading" } | { status: "error" } | { status: "ok"; routes: RouteSummary[]; live: boolean };

/** Tarjetas por tanda: con un centenar de golpe, en el móvil no había forma de llegar al mapa. */
const TANDA = 12;

const kmEntre = (a: [number, number], b: [number, number]) => haversine({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) / 1000;

type Props = { inicios?: Record<string, [number, number]>; catalogo: RutaCatalogo[] };

export function RoutesSection(props: Props) {
  // Las favoritas tienen su propia pantalla, «Mis rutas».
  return useSearchParams().get("favoritas") === "1" ? <MisRutas catalogo={props.catalogo} /> : <Listado {...props} />;
}

function Listado({ inicios = {}, catalogo }: Props) {
  const params = useSearchParams();
  const { preferencias: { unidades } } = usePreferencias();
  const medidas = new Map(catalogo.map((r) => [r.id, r]));
  const mapaRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<ListState>({ status: "loading" });
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [distance, setDistance] = useState(0);
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [aqui, setAqui] = useState<[number, number]>();
  const [avisoCerca, setAvisoCerca] = useState("");
  const [kind, setKind] = useState<"" | "dia" | "varios">("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tanda, setTanda] = useState({ filtros: "", n: TANDA });
  const [detail, setDetail] = useState<{ id: string; route: RouteDetail | null } | null>(null);

  // El mapa y los datos solo se cargan cuando la sección se acerca a la pantalla.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "400px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    getRoutes(controller.signal)
      .then((result) => setList({ status: "ok", ...result }))
      .catch(() => { if (!controller.signal.aborted) setList({ status: "error" }); });
    return () => controller.abort();
  }, [near, attempt]);

  const rutas = list.status === "ok" ? list.routes : [];
  const cargando = list.status === "loading";
  const fallo = list.status === "error";
  const range = DISTANCES[distance] ?? DISTANCES[0]!;
  const plain = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const consulta = plain(query.trim());
  const visible = rutas.filter((r) =>
    (!difficulty || r.difficulty === difficulty)
    && (distance < 2 ? r.km >= range.min : r.km > range.min) && r.km <= range.max
    && (!kind || (kind === "varios") === Boolean(r.multiDay))
    && plain(`${r.name} ${r.province ?? ""}`).includes(consulta)
  );
  const lejos = (id: string) => aqui && inicios[id] ? kmEntre(aqui, inicios[id]) : Infinity;
  if (aqui) visible.sort((a, b) => lejos(a.id) - lejos(b.id));
  const salidas = visible.flatMap((r) => inicios[r.id] ? [{ id: r.id, nombre: r.name, posicion: inicios[r.id]! }] : []);
  const filtros = JSON.stringify([difficulty, distance, kind, consulta, Boolean(aqui)]);
  const cuantas = tanda.filtros === filtros ? tanda.n : TANDA;
  const hayFiltros = Boolean(difficulty || distance || kind || query);

  function cerca() {
    if (aqui) { setAqui(undefined); setAvisoCerca(""); return; }
    if (!navigator.geolocation) { setAvisoCerca("Este navegador no sabe dónde estás."); return; }
    if (avisoCerca.startsWith("Buscando")) return;
    setAvisoCerca("Buscando dónde estás…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setAqui([p.coords.latitude, p.coords.longitude]);
        setSelectedId(null);
        setAvisoCerca("Primero las salidas más cercanas, en línea recta; las rutas sin medir van al final. Tu posición no se guarda (para pintar el mapa se piden a OpenStreetMap las imágenes de esa zona).");
      },
      () => setAvisoCerca("No he podido saber dónde estás. Revisa el permiso de ubicación."),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const activeId = visible.some((r) => r.id === selectedId) ? selectedId : (visible[0]?.id ?? null);

  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    getRoute(activeId, controller.signal)
      .then((route) => setDetail({ id: activeId, route }))
      .catch(() => { if (!controller.signal.aborted) setDetail({ id: activeId, route: null }); });
    return () => controller.abort();
  }, [activeId]);

  const current = detail?.id === activeId ? detail.route : null;
  const detailFailed = !current && detail !== null && detail.id === activeId && detail.route === null;
  const select = "field mt-1 block w-full";

  // Las cifras medidas por PEAK mandan sobre las del recorrido en directo, para que coincidan con la ficha.
  const medida = current ? medidas.get(current.id) : undefined;
  const subida = current && (medida?.desnivelM ?? current.elevationGain);

  return (
    <section id="rutas" ref={sectionRef} aria-labelledby="rutas-titulo">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-4 sm:py-8">
        <h1 id="rutas-titulo" className="text-3xl">Elige por dónde tirar</h1>

        <label className="block max-w-xl font-bold">Buscar por nombre o zona
          <input type="search" className={select} value={query} placeholder="Calderona, Penyagolosa, PR-CV 79…" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="space-y-2">
          {rutas.some((r) => r.difficulty) &&
            <Chips titulo="Dificultad" activo={difficulty} elegir={setDifficulty}
              opciones={[{ valor: "", label: "Todas" }, ...DIFFICULTIES.map((d) => ({ valor: d, label: DIFFICULTY_LABEL[d] }))]} />}
          <Chips titulo="Tipo de ruta" activo={kind} elegir={setKind} opciones={[
            { valor: "", label: "Todas" }, { valor: "dia", label: "De un día" }, { valor: "varios", label: "Varios días" },
          ]} />
          <Chips titulo="Distancia" activo={distance} elegir={setDistance}
            opciones={DISTANCES.map((d, valor) => ({ valor, label: d.label }))} />
          <button type="button" className="chip" aria-pressed={Boolean(aqui)} onClick={cerca}>Cerca de mí</button>
          <p role="status" className="text-sm text-ink-soft empty:hidden">{avisoCerca}</p>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div ref={mapaRef} tabIndex={-1} aria-label="Mapa de la ruta seleccionada" role="region" className="ticket isolate h-80 scroll-mt-24 overflow-hidden sm:h-[28rem]">{near && <RoutesMap route={current} posicion={aqui} puntos={salidas} alElegir={setSelectedId} encuadrarPosicion />}</div>
          <div className="ticket space-y-3 p-4" aria-live="polite">
            {current ? <>
              <h2 className="text-lg [overflow-wrap:anywhere]">{current.name}</h2>
              <dl className="grid grid-cols-3 gap-2 lg:grid-cols-1">
                <Dato titulo="Longitud" valor={distancia(medida?.km ?? current.km, unidades)} />
                {subida != null && <Dato titulo="Desnivel" valor={`+${subida.toLocaleString("es-ES")} m`} />}
                {current.difficulty && <Dato titulo="Dificultad" valor={DIFFICULTY_LABEL[current.difficulty]} />}
              </dl>
              <div className="flex items-center gap-2">
                <Link prefetch={false} href={`/rutas/${current.id}`} className="btn btn-primary flex-1">Ver ficha</Link>
                <Favorita id={current.id} nombre={current.name} />
              </div>
              {current.tips.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{current.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
            </> : <p>{detailFailed ? "No he podido cargar el detalle de esta ruta." : "Elige una ruta para ver sus datos."}</p>}
          </div>
        </div>

        {list.status === "ok" && list.live && (
          <p className="rounded-field border border-gold/40 bg-gold-wash px-4 py-2 text-sm font-semibold">
            Recorridos en directo de OpenStreetMap, sin revisar por el equipo: aún no tienen dificultad ni consejos.
          </p>
        )}

        <div aria-live="polite" className="min-h-[24rem]">
          {cargando && <p>Buscando rutas…</p>}
          {fallo && (
            <div className="ticket p-5">
              <p>No he podido traer las rutas. Puede ser la cobertura o el servidor.</p>
              <button type="button" className="btn btn-outline mt-4" onClick={() => { setList({ status: "loading" }); setAttempt((a) => a + 1); }}>Reintentar</button>
            </div>
          )}
          {!cargando && !fallo && visible.length === 0 && <p className="ticket p-5">{rutas.length === 0 ? "Todavía no hay rutas cargadas." : "No hay rutas con esos filtros. Afloja un poco y vuelve a mirar."}</p>}
          {!cargando && visible.length === 0 && hayFiltros && <button type="button" className="chip mt-3" onClick={() => { setDifficulty(""); setDistance(0); setKind(""); setQuery(""); }}>Quitar filtros</button>}
          {visible.length > 0 && <p className="mb-3 font-bold">{visible.length} {visible.length === 1 ? "ruta" : "rutas"}</p>}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.slice(0, cuantas).map((r) => (
              <li key={r.id} className="min-w-0">
                <RouteCard ruta={r} medida={medidas.get(r.id)} activa={r.id === activeId} aKm={aqui && inicios[r.id] ? lejos(r.id) : undefined} seleccionar={() => {
                  setSelectedId(r.id);
                  mapaRef.current?.focus({ preventScroll: true });
                  mapaRef.current?.scrollIntoView({ block: "start" });
                }} />
              </li>
            ))}
            {visible.length > cuantas && <li className="sm:col-span-full">
              <button type="button" className="btn btn-outline w-full" onClick={() => setTanda({ filtros, n: cuantas + TANDA })}>Ver más rutas ({visible.length - cuantas} más)</button>
            </li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return <div className="min-w-0 rounded-field border border-line bg-card/70 p-2">
    <dt className="text-xs text-ink-soft">{titulo}</dt>
    <dd className="font-extrabold tabular-nums">{valor}</dd>
  </div>;
}

function Chips<T extends string | number>({ titulo, opciones, activo, elegir }: {
  titulo: string;
  opciones: { valor: T; label: string }[];
  activo: T;
  elegir: (valor: T) => void;
}) {
  // En el móvil cada grupo va en una sola línea que se desliza, para que el mapa no quede lejos.
  return <fieldset className="min-w-0">
    <legend className="sr-only">{titulo}</legend>
    <div className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] sm:flex-wrap [&>button]:shrink-0">
      {opciones.map(({ valor, label }) => <button key={valor} type="button" className="chip"
        aria-pressed={activo === valor} onClick={() => elegir(valor)}>{label}</button>)}
    </div>
  </fieldset>;
}
