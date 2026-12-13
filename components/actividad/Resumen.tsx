"use client";

import { useState } from "react";
import { Icono } from "@/components/iconos";
import { Fila } from "@/components/ui/Fila";
import { Foto } from "@/components/ui/Foto";
import { Segmentos } from "@/components/ui/Segmentos";
import { INICIOS } from "@/lib/catalogo";
import { DatosRuta } from "@/components/DatosRuta";
import { Barras } from "@/components/ui/Barras";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { agruparDistancia, filtrarActividades, GRABACIONES_INICIALES, PERIODOS, type Periodo } from "@/lib/demo/actividad";
import { ACTIVIDADES, HOY_DEMO, totales } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { duracion, enUnidades, numero, ritmo } from "./formato";

const fecha = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "UTC" });
const opciones = PERIODOS.map((periodo) => [periodo, periodo] as const);
const agrupacion = { Semana: "día", Mes: "semana", Año: "mes", Todo: "año" };

/** Tu actividad, dentro del perfil. */
export function Resumen() {
  return <SoloConDemos>
    <section id="actividad" aria-labelledby="mi-actividad" className="scroll-mt-20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="mi-actividad" className="text-2xl">Mi actividad</h2>
        <DemoMarca />
      </div>
      <ResumenDemo />
    </section>
  </SoloConDemos>;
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

  const maximo = Math.max(1, ...barras.map(({ valor }) => valor));
  const cifras = [
    { titulo: "Distancia", valor: distancia(total.km, unidades) },
    { titulo: "Tiempo", valor: duracion(total.minutos) },
    { titulo: "Desnivel", valor: `+${numero(total.desnivelM)} m` },
    { titulo: "Rutas", valor: numero(total.rutas) },
  ];

  return <>
    <section className="space-y-3" aria-labelledby="totales-actividad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="totales-actividad" className="sr-only">Tus cifras</h2>
        <div className="min-w-0 max-sm:[&_.segmentos>button]:min-w-0 max-sm:[&_.segmentos>button]:px-2.5">
          <Segmentos titulo="Periodo" opciones={opciones} valor={periodo}
            elegir={(opcion) => { setPeriodo(opcion); setSeleccion(undefined); }} />
        </div>
        <p className="text-sm text-ink-soft">Hasta el {fecha.format(new Date(HOY_DEMO))}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {cifras.map(({ titulo, valor }) => <div key={titulo} className="ticket min-w-0 px-3 py-2">
          <dt className="text-sm text-ink-soft">{titulo}</dt>
          <dd className="text-lg font-extrabold tabular-nums wrap-anywhere">{valor}</dd>
        </div>)}
      </dl>
    </section>
    <section className="ticket min-w-0 space-y-3 p-3 sm:p-5">
      <h2 className="text-lg">Distancia por {agrupacion[periodo]} <span className="text-sm text-ink-soft">({unidades})</span></h2>
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 pt-2 pb-5">
        <div aria-hidden="true" className="flex h-36 flex-col justify-between text-right text-[0.625rem] leading-none tabular-nums text-ink-soft">
          {[1, .75, .5, .25, 0].map((parte) => <span key={parte}>{numero(maximo * parte, 2)}</span>)}
        </div>
        <div className="relative min-w-0 [&_ul]:h-36 [&_ul]:gap-1 [&_li]:relative [&_li>span:last-child]:absolute [&_li>span:last-child]:top-full [&_li>span:last-child]:mt-1 max-sm:[&_li>span:last-child]:text-[0.5625rem]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((linea) => <span key={linea} className="border-t border-line" />)}
          </div>
          <Barras datos={barras} unidad={unidades} titulo={`Distancia por ${agrupacion[periodo]}`} />
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-ink-soft">
        <p>Ritmo medio · {ritmo(total.km, total.minutos, unidades)}</p>
        {periodo === "Mes" && <p>Cada barra indica el primer día del tramo semanal.</p>}
      </div>
    </section>
    <section className="space-y-3">
      <h3 className="text-xl">Actividad reciente</h3>
      {lista.length === 0 && <p className="text-ink-soft">Aún no hay rutas en este periodo.</p>}
      <ul className="space-y-2">
        {lista.map((actividad) => <li key={actividad.id}>
          <Fila onClick={() => setSeleccion(activa?.id === actividad.id ? undefined : actividad.id)}
            media={<Foto ruta={actividad.ruta.id} zona={actividad.ruta.zona} coordenada={INICIOS[actividad.ruta.id]} mini className="size-14 shrink-0 rounded-2xl" />}
            titulo={actividad.ruta.nombre}
            className="[&>span:nth-child(2)>span]:whitespace-normal [&>span:nth-child(2)>span]:wrap-anywhere"
            detalle={<><time dateTime={actividad.fecha}>{fecha.format(new Date(actividad.fecha))}</time>
              {simuladas.has(actividad.id) && " · simulada"}
              <span className="block">{distancia(actividad.km, unidades)} · +{numero(actividad.desnivelM)} m · {duracion(actividad.minutos)}</span></>}
            fin={<span className={activa?.id === actividad.id ? "rotate-90" : ""}>
              <Icono nombre="flecha" /><span className="sr-only">{activa?.id === actividad.id ? "Ocultar detalle" : "Ver detalle"}</span>
            </span>} />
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
