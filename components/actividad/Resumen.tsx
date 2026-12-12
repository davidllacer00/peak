"use client";

import { useState } from "react";
import { DatosRuta } from "@/components/DatosRuta";
import { Barras } from "@/components/ui/Barras";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { agruparDistancia, filtrarActividades, GRABACIONES_INICIALES, PERIODOS, type Periodo } from "@/lib/demo/actividad";
import { ACTIVIDADES, HOY_DEMO, totales } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { duracion, enUnidades, numero, ritmo } from "./formato";

const fecha = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" });
const agrupacion = { Semana: "día", Mes: "semana", Año: "mes", Todo: "año" };

export function Resumen() {
  return <Pantalla area="actividad" titulo="Resumen" marca={<DemoMarca />}>
    <SoloConDemos><ResumenDemo /></SoloConDemos>
  </Pantalla>;
}

function ResumenDemo() {
  const [periodo, setPeriodo] = useState<Periodo>("Mes");
  const [seleccion, setSeleccion] = useState<string>();
  const [grabaciones] = useDemo("actividades", GRABACIONES_INICIALES);
  const { preferencias: { unidades } } = usePreferencias();
  const lista = filtrarActividades([...grabaciones, ...ACTIVIDADES], periodo);
  const total = totales(lista);
  const activa = lista.find((actividad) => actividad.id === seleccion);
  const simuladas = new Set(grabaciones.map(({ id }) => id));
  const barras = agruparDistancia(lista, periodo).map(({ etiqueta, valor }) => ({ etiqueta, valor: enUnidades(valor, unidades) }));

  return <>
    <section className="ticket space-y-4 p-4 sm:p-6" aria-labelledby="totales-actividad">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="totales-actividad" className="text-2xl">Tus cifras</h2>
        <p className="text-sm text-ink-soft">Hasta el {fecha.format(new Date(HOY_DEMO))}</p>
      </div>
      <div role="group" aria-label="Periodo" className="flex flex-wrap gap-2">
        {PERIODOS.map((opcion) => <button key={opcion} type="button" className="chip" aria-pressed={periodo === opcion}
          onClick={() => { setPeriodo(opcion); setSeleccion(undefined); }}>{opcion}</button>)}
      </div>
      <DatosRuta datos={[
        { titulo: "Rutas", valor: numero(total.rutas), icono: "rutas" },
        { titulo: "Distancia", valor: distancia(total.km, unidades), icono: "distancia" },
        { titulo: "Tiempo", valor: duracion(total.minutos), icono: "tiempo" },
        { titulo: "Desnivel", valor: `+${numero(total.desnivelM)} m`, icono: "subida" },
        { titulo: "Ritmo medio", valor: ritmo(total.km, total.minutos, unidades), icono: "actividad" },
      ]} />
    </section>
    <section className="ticket min-w-0 space-y-3 p-4 sm:p-6">
      <h2 className="text-2xl">Distancia por {agrupacion[periodo]}</h2>
      {periodo === "Mes" && <p className="text-sm text-ink-soft">Cada barra indica el primer día del tramo semanal.</p>}
      <div className="max-sm:[&_ul]:gap-1 max-sm:[&_li>span:last-child]:text-[0.625rem]">
        <Barras datos={barras} unidad={unidades} titulo={`Distancia por ${agrupacion[periodo]}`} />
      </div>
    </section>
    <section className="ticket space-y-3 p-4 sm:p-6">
      <h2 className="text-2xl">Historial</h2>
      {lista.length === 0 && <p className="text-ink-soft">Aún no hay rutas en este periodo.</p>}
      <ul className="divide-y divide-line">
        {lista.map((actividad) => <li key={actividad.id} className="py-2">
          <button type="button" className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-field px-2 py-2 text-left hover:bg-mint"
            aria-expanded={activa?.id === actividad.id} onClick={() => setSeleccion(activa?.id === actividad.id ? undefined : actividad.id)}>
            <span className="min-w-0 font-bold">{actividad.ruta.nombre}</span>
            <span className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <time dateTime={actividad.fecha}>{fecha.format(new Date(actividad.fecha))}</time>
              {simuladas.has(actividad.id) && <span className="badge px-2 py-0.5">simulada</span>}
            </span>
          </button>
          {activa?.id === actividad.id && <div className="space-y-2 px-2 pb-2 pt-1">
            <h3 className="text-lg">Detalle de la salida</h3>
            <p className="text-sm text-ink-soft">{activa.ruta.zona}</p>
            <DatosRuta datos={[
              { titulo: "Distancia", valor: distancia(activa.km, unidades), icono: "distancia" },
              { titulo: "Tiempo", valor: duracion(activa.minutos), icono: "tiempo" },
              { titulo: "Desnivel", valor: `+${numero(activa.desnivelM)} m`, icono: "subida" },
              { titulo: "Ritmo medio", valor: ritmo(activa.km, activa.minutos, unidades), icono: "actividad" },
            ]} />
          </div>}
        </li>)}
      </ul>
    </section>
  </>;
}
