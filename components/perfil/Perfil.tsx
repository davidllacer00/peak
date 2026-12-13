"use client";

import { useState } from "react";
import { ACTIVIDADES, totales } from "@/lib/demo/datos";
import { sumar, useHechas } from "@/lib/hechas";
import { useFavoritas } from "@/lib/peak/favoritas";
import { AVATARES, EXPERIENCIAS, RITMOS } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Resumen } from "../actividad/Resumen";
import { Icono } from "../iconos";
import { Avatar } from "../ui/Avatar";
import { Fila } from "../ui/Fila";
import { Foto } from "../ui/Foto";
import { DemoMarca, SoloConDemos } from "../ui/DemoMarca";
import { Pantalla } from "../ui/Pantalla";
import { Gustos, Monte, Presentacion, useCampos } from "./Campos";

function Cifras({ datos, unidades }: { datos: { rutas: number; km: number; desnivelM: number }; unidades: "km" | "mi" }) {
  return <dl className="mt-4 grid grid-cols-3 gap-2">
    {[["Rutas", String(datos.rutas)], ["Distancia", distancia(datos.km, unidades)], ["Subida", `${datos.desnivelM.toLocaleString("es-ES")} m`]].map(([k, val]) =>
      <div key={k} className="flex flex-col-reverse rounded-field bg-card/80 p-2"><dt className="text-sm text-ink-soft">{k}</dt><dd className="whitespace-nowrap font-extrabold tabular-nums sm:text-lg">{val}</dd></div>)}
  </dl>;
}

export function Perfil() {
  const campos = useCampos();
  const [editando, setEditando] = useState(false);
  const favoritas = useFavoritas();
  const v = campos.valor;
  const hechas = useHechas();
  const mias = sumar(hechas);
  const ejemplo = totales(ACTIVIDADES);
  const nombre = v.nombre.trim() || "Senderista";
  const rasgos = [EXPERIENCIAS.find(([k]) => k === v.experiencia)?.[1], RITMOS.find(([k]) => k === v.nivel)?.[1] && `Ritmo ${RITMOS.find(([k]) => k === v.nivel)![1].toLowerCase()}`, ...v.zonas].filter(Boolean);

  return <Pantalla area="mipeak" titulo="Tu perfil" ancho="max-w-3xl">
    {!campos.listo ? <p role="status">Un momento…</p> : <>
      <section aria-label="Resumen" className="ticket overflow-hidden text-center">
        <Foto nombre="mariola" className="h-36 sm:h-48" />
        <div className="relative -mt-12 px-5 pb-5">
          <span className="inline-block rounded-full border-4 border-white"><Avatar nombre={nombre} color={AVATARES[v.avatar] ?? AVATARES[0]} className="size-24 text-3xl" /></span>
          <h2 className="mt-2 text-2xl [overflow-wrap:anywhere]">{nombre}</h2>
          <p className="text-ink-soft">{rasgos.length ? rasgos.join(" · ") : "Aún no me has contado cómo andas."}</p>
          {hechas.length > 0 ? <>
            <Cifras datos={mias} unidades={v.unidades} />
            <p className="mt-2 text-xs text-ink-soft">Tus rutas marcadas como hechas. Distancia y subida según la ficha.</p>
          </> : <SoloConDemos>
            <Cifras datos={ejemplo} unidades={v.unidades} />
            <div className="mt-2"><DemoMarca>Cifras de ejemplo, no son tuyas</DemoMarca></div>
          </SoloConDemos>}
        </div>
      </section>

      <nav aria-label="Lo tuyo" className="space-y-2">
        <Fila href="#actividad" media={<Icono nombre="actividad" />} titulo="Mi actividad" />
        <Fila href="/rutas?favoritas=1" media={<Icono nombre="corazon" />} titulo="Favoritas" detalle={`${favoritas.length} ${favoritas.length === 1 ? "ruta" : "rutas"}`} />
        <Fila href="/cuenta" media={<Icono nombre="rutas" />} titulo="Mis viajes" />
        <Fila href="/planificar" media={<Icono nombre="mapa" />} titulo="Mis planificaciones" />
        <Fila href="/actividad/descargas" media={<Icono nombre="descarga" />} titulo="Descargas" />
        <Fila href="/logros" media={<Icono nombre="trofeo" />} titulo="Logros" />
        <Fila href="/ajustes" media={<Icono nombre="ajustes" />} titulo="Ajustes" />
        <Fila href="/bienvenida" media={<Icono nombre="destello" />} titulo="Repetir la bienvenida" />
      </nav>

      <button type="button" className="btn btn-outline w-full" aria-expanded={editando} aria-controls="editar" onClick={() => setEditando(!editando)}>{editando ? "Cerrar la edición" : "Editar perfil"}</button>
      <div id="editar" hidden={!editando} className="space-y-4">
        <section aria-labelledby="quien" className="ticket space-y-4 p-6"><h2 id="quien" className="text-xl">Cómo te llamo</h2><Presentacion valor={v} guardar={campos.guardar} /></section>
        <section aria-labelledby="andas" className="ticket space-y-4 p-6"><h2 id="andas" className="text-xl">Cómo andas</h2><Monte valor={v} guardar={campos.guardar} /></section>
        <section aria-labelledby="gusta" className="ticket space-y-4 p-6"><h2 id="gusta" className="text-xl">Qué te gusta</h2><Gustos valor={v} guardar={campos.guardar} /></section>
      </div>
      <Resumen />
    </>}
  </Pantalla>;
}
