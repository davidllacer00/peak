"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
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

export function RoutesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<ListState>({ status: "loading" });
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [distance, setDistance] = useState(0);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"" | "dia" | "varios">("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const range = DISTANCES[distance] ?? DISTANCES[0]!;
  const plain = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const visible = list.status === "ok"
    ? list.routes.filter((r) => (!difficulty || r.difficulty === difficulty) && r.km >= range.min && r.km <= range.max && (!kind || (kind === "varios") === Boolean(r.multiDay)) && plain(`${r.name} ${r.province ?? ""}`).includes(plain(query.trim())))
    : [];
  const activeId = visible.some((r) => r.id === selectedId) ? selectedId : (visible[0]?.id ?? null);

  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    getRoute(activeId, controller.signal)
      .then((route) => setDetail({ id: activeId, route }))
      .catch(() => { if (!controller.signal.aborted) setDetail({ id: activeId, route: null }); });
    return () => controller.abort();
  }, [activeId]);

  const current = detail && detail.id === activeId ? detail.route : null;
  const detailFailed = detail !== null && detail.id === activeId && detail.route === null;
  const select = "mt-1 block min-h-12 w-full rounded-full border-2 border-ink bg-card px-4 font-normal";

  return (
    <section id="rutas" ref={sectionRef} aria-labelledby="rutas-titulo" className="bg-paper-2">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <p className="font-hand text-3xl text-clay">Rutas</p>
        <h2 id="rutas-titulo" className="mt-1 text-4xl sm:text-5xl">Elige por dónde tirar</h2>

        {list.status === "ok" && list.live && (
          <p className="mt-4 inline-block rounded-lg border-2 border-[#2b2118] bg-mustard px-4 py-2 font-bold text-[#2b2118]">
            Recorridos en directo de OpenStreetMap, sin revisar por el equipo: aún no tienen dificultad, desnivel ni consejos.
          </p>
        )}

        <div className="mt-6 grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <label className="font-bold sm:col-span-2">Buscar por nombre o zona
            <input type="search" className={select} value={query} placeholder="Calderona, Penyagolosa, PR-CV 79…" onChange={(e) => setQuery(e.target.value)} />
          </label>
          {!(list.status === "ok" && list.live) && <label className="font-bold">Dificultad
            <select className={select} value={difficulty} onChange={(e) => setDifficulty(DIFFICULTIES.find((d) => d === e.target.value) ?? "")}>
              <option value="">Todas</option>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>)}
            </select>
          </label>}
          <label className="font-bold">Tipo de ruta
            <select className={select} value={kind} onChange={(e) => setKind(e.target.value === "dia" || e.target.value === "varios" ? e.target.value : "")}>
              <option value="">Todas</option>
              <option value="dia">De un día</option>
              <option value="varios">Senderos de varios días</option>
            </select>
          </label>
          <label className="font-bold">Distancia
            <select className={select} value={distance} onChange={(e) => setDistance(Number(e.target.value))}>
              {DISTANCES.map((d, i) => <option key={d.label} value={i}>{d.label}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div aria-live="polite" className="min-h-[24rem]">
            {list.status === "loading" && <p>Buscando rutas…</p>}
            {list.status === "error" && (
              <div className="ticket p-5">
                <p>No he podido traer las rutas. Puede ser la cobertura o el servidor.</p>
                <button type="button" className="btn mt-4 bg-card" onClick={() => { setList({ status: "loading" }); setAttempt((a) => a + 1); }}>Reintentar</button>
              </div>
            )}
            {list.status === "ok" && visible.length === 0 && <p className="ticket p-5">{list.routes.length === 0 ? "Todavía no hay rutas cargadas." : "No hay rutas con esos filtros. Afloja un poco y vuelve a mirar."}</p>}
            {list.status === "ok" && <p className="mb-3 font-bold">{visible.length} rutas</p>}
            <ul className="max-h-[36rem] space-y-4 overflow-y-auto pb-2 pr-2">
              {visible.map((r) => (
                <li key={r.id}>
                  <button type="button" aria-pressed={r.id === activeId} onClick={() => setSelectedId(r.id)}
                    className={`ticket w-full cursor-pointer p-4 text-left ${r.id === activeId ? "!bg-mustard text-[#2b2118]" : ""}`}>
                    <span className="block font-title text-xl">{r.name}</span>
                    <span className="mt-1 block text-sm">{r.km.toLocaleString("es-ES")} km · {[r.elevationGain === null ? null : `+${r.elevationGain} m`, r.difficulty ? DIFFICULTY_LABEL[r.difficulty] : "Sin clasificar", r.province, r.multiDay ? "varios días" : null].filter(Boolean).join(" · ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="ticket isolate h-80 overflow-hidden sm:h-96">{near && <RoutesMap route={current} />}</div>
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
