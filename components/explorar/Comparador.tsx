"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { RutaCatalogo } from "@/lib/para-ti";
import { NIVELES } from "@/lib/niveles";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { field } from "../AuthForm";

const duracion = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const corto = (n: string) => n.split(" · ")[0]!;

export function Comparador({ catalogo }: { catalogo: RutaCatalogo[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { preferencias: { unidades, nivel } } = usePreferencias();
  // La misma ruta dos veces no se compara: la repetida queda como hueco.
  const ids = (params.get("ids") ?? "").split(",").slice(0, 3).map((id, i, todos) => todos.indexOf(id) === i ? id : "");
  const rutas = ids.flatMap((id) => catalogo.filter((r) => r.id === id));
  const poner = (i: number, id: string) => {
    const nuevas = [0, 1, 2].map((j) => j === i ? id : ids[j] ?? "");
    router.replace(`/comparar?ids=${nuevas.join(",")}`, { scroll: false });
  };

  const explicacion: string[] = [];
  if (rutas.length > 1) {
    const corta = [...rutas].sort((a, b) => a.km - b.km)[0]!;
    const suave = [...rutas].sort((a, b) => a.desnivelM - b.desnivelM)[0]!;
    explicacion.push(corta === suave ? `${corto(corta.nombre)} es la más corta y la que menos sube.` : `La más corta es ${corto(corta.nombre)}; la que menos sube, ${corto(suave.nombre)}.`);
    if (nivel) {
      const n = NIVELES[nivel];
      const encajan = rutas.filter((r) => r.km >= n.minKm && r.km <= n.maxKm && r.desnivelM <= n.maxDesnivel);
      explicacion.push(encajan.length ? `Para tu ritmo ${nivel} encajan: ${encajan.map((r) => corto(r.nombre)).join(", ")}.` : `Ninguna encaja del todo en tu ritmo ${nivel}.`);
    } else explicacion.push("Si me dices tu ritmo en tu perfil, te digo cuál te va mejor.");
  }

  const filas: [string, (r: RutaCatalogo) => string][] = [
    ["Zona", (r) => r.zona], ["Distancia", (r) => distancia(r.km, unidades)], ["Subida", (r) => `+${r.desnivelM} m`],
    ["Bajada", (r) => `−${r.desnivelM} m`], ["Tiempo andando", (r) => duracion(r.duracionMin)], ["Tipo", (r) => r.circular ? "Circular" : "Ida y vuelta"],
  ];

  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3">
      {[0, 1, 2].map((i) => <label key={i} className="min-w-0 font-bold">Ruta {i + 1}{i === 2 && " (opcional)"}
        <select className={field} value={ids[i] ?? ""} onChange={(e) => poner(i, e.target.value)}>
          <option value="">Elige…</option>
          {catalogo.map((r) => <option key={r.id} value={r.id} disabled={r.id !== ids[i] && ids.includes(r.id)}>{r.zona}: {r.nombre}</option>)}
        </select>
      </label>)}
    </div>
    {rutas.length < 2 ? <p className="ticket p-5">Elige al menos dos rutas para verlas lado a lado.</p> : <>
      <div className="ticket space-y-1 p-5"><h2 className="text-xl">Lo que te diría Tío Pepe</h2>{explicacion.map((t) => <p key={t}>{t}</p>)}</div>
      <div className="ticket overflow-x-auto p-2 sm:p-3" tabIndex={0} role="region" aria-label="Comparación">
        <table className="w-full border-separate border-spacing-y-1 text-left text-sm [overflow-wrap:anywhere] sm:text-base">
          <thead><tr><th scope="col"><span className="sr-only">Dato</span></th>{rutas.map((r, i) => <th key={i} scope="col" className="p-1 align-top sm:p-2"><Link className="inline-flex min-h-11 items-center underline" href={`/rutas/${r.id}`}>{corto(r.nombre)}</Link></th>)}</tr></thead>
          <tbody>{filas.map(([nombre, valor]) => <tr key={nombre}><th scope="row" className="p-1 text-sm font-semibold text-ink-soft [overflow-wrap:normal] sm:p-2">{nombre}</th>{rutas.map((r, i) => <td key={i} className="p-1 font-bold tabular-nums sm:p-2">{valor(r)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="text-sm text-ink-soft">Distancias y desniveles aproximados. La dificultad no está disponible para estas rutas.</p>
    </>}
  </div>;
}
