"use client";

import Link from "next/link";
import { ACTIVIDADES, totales } from "@/lib/demo/datos";
import { useFavoritas } from "@/lib/peak/favoritas";
import { AVATARES, EXPERIENCIAS, RITMOS } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Avatar } from "../ui/Avatar";
import { DemoMarca, SoloConDemos } from "../ui/DemoMarca";
import { Pantalla } from "../ui/Pantalla";
import { Gustos, Monte, Presentacion, useCampos } from "./Campos";

export function Perfil() {
  const campos = useCampos();
  const favoritas = useFavoritas();
  const v = campos.valor;
  const ejemplo = totales(ACTIVIDADES);
  const nombre = v.nombre.trim() || "Senderista";
  const rasgos = [EXPERIENCIAS.find(([k]) => k === v.experiencia)?.[1], RITMOS.find(([k]) => k === v.nivel)?.[1] && `Ritmo ${RITMOS.find(([k]) => k === v.nivel)![1].toLowerCase()}`, ...v.zonas].filter(Boolean);

  return <Pantalla area="mipeak" titulo="Tu perfil">
    {!campos.listo ? <p role="status">Un momento…</p> : <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-6">
        <section aria-label="Resumen" className="ticket p-6 text-center">
          <Avatar nombre={nombre} color={AVATARES[v.avatar] ?? AVATARES[0]} className="size-24 text-3xl" />
          <h2 className="mt-3 text-2xl [overflow-wrap:anywhere]">{nombre}</h2>
          <p className="text-ink-soft">{rasgos.length ? rasgos.join(" · ") : "Aún no me has contado cómo andas."}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link className="chip" href="/rutas?favoritas=1">{favoritas.length} favoritas</Link>
            <Link className="chip" href="/cuenta">Mis viajes</Link>
            <Link className="chip" href="/planificar">Mis planificaciones</Link>
            <Link className="chip" href="/bienvenida">Repetir la bienvenida</Link>
          </div>
        </section>
        <SoloConDemos>
          <section aria-labelledby="cifras" className="ticket space-y-3 p-6">
            <h2 id="cifras" className="text-xl">Tu actividad</h2>
            <DemoMarca>Cifras de ejemplo, no son tuyas</DemoMarca>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[["Rutas", String(ejemplo.rutas)], ["Distancia", distancia(ejemplo.km, v.unidades)], ["Subida", `${ejemplo.desnivelM.toLocaleString("es-ES")} m`]].map(([k, val]) =>
                <div key={k} className="rounded-field bg-card/70 p-3"><dt className="text-sm text-ink-soft">{k}</dt><dd className="text-lg font-extrabold tabular-nums">{val}</dd></div>)}
            </dl>
            <div className="flex flex-wrap gap-2"><Link className="chip" href="/actividad">Ver estadísticas</Link><Link className="chip" href="/logros">Ver logros</Link></div>
          </section>
        </SoloConDemos>
      </div>
      <div className="space-y-6">
        <section aria-labelledby="quien" className="ticket space-y-4 p-6"><h2 id="quien" className="text-xl">Cómo te llamo</h2><Presentacion valor={v} guardar={campos.guardar} /></section>
        <section aria-labelledby="andas" className="ticket space-y-4 p-6"><h2 id="andas" className="text-xl">Cómo andas</h2><Monte valor={v} guardar={campos.guardar} /></section>
        <section aria-labelledby="gusta" className="ticket space-y-4 p-6"><h2 id="gusta" className="text-xl">Qué te gusta</h2><Gustos valor={v} guardar={campos.guardar} /></section>
      </div>
    </div>}
  </Pantalla>;
}
