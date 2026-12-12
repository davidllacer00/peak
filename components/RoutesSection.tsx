"use client";

import { useSearchParams } from "next/navigation";
import { useFavoritas } from "@/lib/peak/favoritas";
import { RouteCard } from "./RouteCard";
import dynamic from "next/dynamic";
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

export function RoutesSection({ inicios = {} }: { inicios?: Record<string, [number, number]> }) {
  const params = useSearchParams();
  const soloFavoritas = params.get("favoritas") === "1";
  const favoritas = useFavoritas();
  const [guardadas, setGuardadas] = useState<{ ids: readonly string[]; rutas: RouteDetail[] }>();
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

  useEffect(() => {
    if (!soloFavoritas || favoritas.length === 0) return;
    const controller = new AbortController();
    void Promise.allSettled(favoritas.map((id) => getRoute(id, controller.signal))).then((resultados) => {
      if (!controller.signal.aborted) {
        setGuardadas({ ids: favoritas, rutas: resultados.flatMap((r) => r.status === "fulfilled" ? [r.value] : []) });
      }
    });
    return () => controller.abort();
  }, [soloFavoritas, favoritas, attempt]);

  const rutas = list.status === "ok" ? list.routes : [];
  const candidatas = soloFavoritas
    ? [...rutas.filter((r) => favoritas.includes(r.id)), ...(guardadas?.rutas ?? []).filter((r) => favoritas.includes(r.id) && !rutas.some((base) => base.id === r.id))]
    : rutas;
  // Al quitar un corazón no se vuelve a "Buscando": solo si hay alguna favorita sin pedir todavía.
  const cargando = soloFavoritas ? favoritas.some((id) => !guardadas?.ids.includes(id)) : list.status === "loading";
  const fallo = soloFavoritas
    ? !cargando && favoritas.some((id) => !candidatas.some((r) => r.id === id))
    : list.status === "error";
  const range = DISTANCES[distance] ?? DISTANCES[0]!;
  const plain = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const consulta = plain(query.trim());
  const visible = candidatas.filter((r) =>
    (!difficulty || r.difficulty === difficulty)
    && (distance < 2 ? r.km >= range.min : r.km > range.min) && r.km <= range.max
    && (!kind || (kind === "varios") === Boolean(r.multiDay))
    && plain(`${r.name} ${r.province ?? ""}`).includes(consulta)
  );
  const lejos = (id: string) => aqui && inicios[id] ? kmEntre(aqui, inicios[id]) : Infinity;
  if (aqui) visible.sort((a, b) => lejos(a.id) - lejos(b.id));
  const salidas = visible.flatMap((r) => inicios[r.id] ? [{ id: r.id, nombre: r.name, posicion: inicios[r.id]! }] : []);
  const filtros = JSON.stringify([difficulty, distance, kind, consulta, soloFavoritas, Boolean(aqui)]);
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
    if (soloFavoritas && guardadas?.rutas.some((r) => r.id === activeId)) return;
    const controller = new AbortController();
    getRoute(activeId, controller.signal)
      .then((route) => setDetail({ id: activeId, route }))
      .catch(() => { if (!controller.signal.aborted) setDetail({ id: activeId, route: null }); });
    return () => controller.abort();
  }, [activeId, guardadas, soloFavoritas]);

  const current = (soloFavoritas && guardadas?.rutas.find((r) => r.id === activeId)) || (detail?.id === activeId ? detail.route : null);
  const detailFailed = !current && detail !== null && detail.id === activeId && detail.route === null;
  const select = "field mt-1 block w-full";

  return (
    <section id="rutas" ref={sectionRef} aria-labelledby="rutas-titulo">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <p className="eyebrow">Rutas</p>
        <h1 id="rutas-titulo" className="mt-1 text-4xl sm:text-5xl">Elige por dónde tirar</h1>

        {list.status === "ok" && list.live && (
          <p className="mt-4 inline-block rounded-field border border-gold/40 bg-gold-wash px-4 py-2 font-semibold">
            Recorridos en directo de OpenStreetMap, sin revisar por el equipo: aún no tienen dificultad, desnivel ni consejos.
          </p>
        )}

        <div className="mt-6 grid gap-4">
          <label className="max-w-xl font-bold">Buscar por nombre o zona
            <input type="search" className={select} value={query} placeholder="Calderona, Penyagolosa, PR-CV 79…" onChange={(e) => setQuery(e.target.value)} />
          </label>
          {candidatas.some((r) => r.difficulty) &&
            <Chips titulo="Dificultad" activo={difficulty} elegir={setDifficulty}
              opciones={[{ valor: "", label: "Todas" }, ...DIFFICULTIES.map((d) => ({ valor: d, label: DIFFICULTY_LABEL[d] }))]} />}
          <Chips titulo="Tipo de ruta" activo={kind} elegir={setKind} opciones={[
            { valor: "", label: "Todas" }, { valor: "dia", label: "De un día" }, { valor: "varios", label: "Senderos de varios días" },
          ]} />
          <Chips titulo="Distancia" activo={distance} elegir={setDistance}
            opciones={DISTANCES.map((d, valor) => ({ valor, label: d.label }))} />
          <div role="group" aria-label="Favoritas y cercanía" className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={soloFavoritas} onClick={() => {
              const nuevas = new URLSearchParams(params.toString());
              if (soloFavoritas) nuevas.delete("favoritas");
              else nuevas.set("favoritas", "1");
              window.history.pushState(null, "", nuevas.size ? `?${nuevas}` : "/rutas");
            }}>Solo favoritas</button>
            <button type="button" className="chip" aria-pressed={Boolean(aqui)} onClick={cerca}>Cerca de mí</button>
          </div>
          <p role="status" className="text-sm text-ink-soft empty:hidden">{avisoCerca}</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div aria-live="polite" className="min-h-[24rem]">
            {cargando && <p>Buscando rutas…</p>}
            {fallo && (
              <div className="ticket p-5">
                <p>{soloFavoritas ? "No he podido traer todas tus favoritas. Puede ser la cobertura o el servidor." : "No he podido traer las rutas. Puede ser la cobertura o el servidor."}</p>
                <button type="button" className="btn btn-outline mt-4" onClick={() => { if (soloFavoritas) setGuardadas(undefined); else setList({ status: "loading" }); setAttempt((a) => a + 1); }}>Reintentar</button>
              </div>
            )}
            {!cargando && !fallo && visible.length === 0 && <p className="ticket p-5">{soloFavoritas && favoritas.length === 0 ? "Aún no has guardado ninguna ruta. Toca el corazón de la que te guste y la tendrás aquí." : !soloFavoritas && rutas.length === 0 ? "Todavía no hay rutas cargadas." : "No hay rutas con esos filtros. Afloja un poco y vuelve a mirar."}</p>}
            {!cargando && visible.length === 0 && hayFiltros && <button type="button" className="chip mt-3" onClick={() => { setDifficulty(""); setDistance(0); setKind(""); setQuery(""); }}>Quitar filtros</button>}
            {visible.length > 0 && <p className="mb-3 font-bold">{visible.length} {visible.length === 1 ? "ruta" : "rutas"}</p>}
            <ul className="grid gap-4 p-2 sm:grid-cols-2 lg:max-h-[48rem] lg:overflow-y-auto">
              {visible.slice(0, cuantas).map((r) => (
                <li key={r.id} className="min-w-0">
                  <RouteCard ruta={r} activa={r.id === activeId} aKm={aqui && inicios[r.id] ? lejos(r.id) : undefined} seleccionar={() => {
                    setSelectedId(r.id);
                    if (window.matchMedia("(width < 64rem)").matches) mapaRef.current?.focus();
                  }} />
                </li>
              ))}
              {visible.length > cuantas && <li className="sm:col-span-2">
                <button type="button" className="btn btn-outline w-full" onClick={() => setTanda({ filtros, n: cuantas + TANDA })}>Ver más rutas ({visible.length - cuantas} más)</button>
              </li>}
            </ul>
          </div>
          <div>
            <div ref={mapaRef} tabIndex={-1} aria-label="Mapa de la ruta seleccionada" role="region" className="ticket isolate h-80 scroll-mt-24 overflow-hidden sm:h-96">{near && <RoutesMap route={current} posicion={aqui} puntos={salidas} alElegir={setSelectedId} encuadrarPosicion />}</div>
            <div aria-live="polite" className="mt-6 min-h-40">
              {detailFailed && <p>No he podido cargar el detalle de esta ruta.</p>}
              {current && (
                <>
                  <h3 className="text-2xl">{current.name}: lo que te diría</h3>
                  {current.tips.length === 0 ? <p className="mt-2">Aún no hay consejos para esta ruta.</p> : (
                    <ul className="mt-3 list-disc space-y-2 pl-5">{current.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


function Chips<T extends string | number>({ titulo, opciones, activo, elegir }: {
  titulo: string;
  opciones: { valor: T; label: string }[];
  activo: T;
  elegir: (valor: T) => void;
}) {
  return <fieldset>
    <legend className="mb-1 font-bold">{titulo}</legend>
    <div className="flex flex-wrap gap-2">
      {opciones.map(({ valor, label }) => <button key={valor} type="button" className="chip"
        aria-pressed={activo === valor} onClick={() => elegir(valor)}>{label}</button>)}
    </div>
  </fieldset>;
}
