import { useState } from "react";
import { Icono, type NombreIcono } from "@/components/iconos";
import { PerfilSubida } from "@/components/PerfilSubida";
import { TrackShape } from "@/components/TrackShape";
import { DemoMarca } from "@/components/ui/DemoMarca";
import { Fila } from "@/components/ui/Fila";
import { Segmentos } from "@/components/ui/Segmentos";
import { CATALOGO } from "@/lib/catalogo";
import { GRABACIONES_INICIALES } from "@/lib/demo/actividad";
import { ACTIVIDADES } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { camposDe, datosCatalogo, duracion, MAX_GPX, type Borrador, type CamposRuta, type Origen } from "@/lib/demo/publicar";
import { coincide } from "@/lib/demo/social";
import { leerGpx } from "@/lib/gpx-importar";
import { usePlanes } from "@/lib/planes";

export const ORIGENES: Record<Origen, string> = {
  actividades: "Mis actividades", gpx: "Importar GPX", catalogo: "Buscar ruta", manual: "Añadir manualmente",
};
const DETALLES: Record<Origen, string> = {
  actividades: "Las que has grabado con PEAK", gpx: "Desde Garmin, Strava, Wikiloc u otros",
  catalogo: "Del catálogo de PEAK", manual: "Sin archivo: escribes tú los datos",
};
const ICONOS: Record<Origen, NombreIcono> = { actividades: "actividad", gpx: "descarga", catalogo: "buscar", manual: "mas" };
const catalogoPorId = new Map(CATALOGO.map((ruta) => [ruta.id, ruta]));

export function ElegirOrigen({ elegir }: { elegir: (origen: Origen) => void }) {
  return <div className="divide-y divide-line">
    {(Object.keys(ORIGENES) as Origen[]).map((origen) =>
      <Fila key={origen} className="min-h-12" media={<span className="grid size-9 shrink-0 place-items-center rounded-field bg-mint text-accent"><Icono nombre={ICONOS[origen]} /></span>}
        titulo={ORIGENES[origen]} detalle={<span className="block whitespace-normal">{DETALLES[origen]}</span>} onClick={() => elegir(origen)} />)}
  </div>;
}

export function ImportarGpx({ actual, actualizar, confirmar, trabajando }: {
  actual: Borrador["gpx"];
  trabajando: (estado: boolean) => void;
  actualizar: (gpx: Borrador["gpx"]) => boolean;
  confirmar: (ruta: CamposRuta) => void;
}) {
  const [aviso, setAviso] = useState("");
  const [leyendo, setLeyendo] = useState(false);

  async function importar(archivo: File) {
    setAviso("");
    if (archivo.size > MAX_GPX) {
      setAviso("El archivo supera el límite de 10 MB.");
      return;
    }
    setLeyendo(true);
    trabajando(true);
    try {
      const texto = await archivo.text();
      const xml = new DOMParser().parseFromString(texto, "application/xml");
      if (xml.documentElement.localName !== "gpx" || xml.querySelector("parsererror")) throw new Error();
      actualizar({ archivo: archivo.name, recorrido: leerGpx(texto) });
    } catch {
      setAviso("No hemos podido leer el recorrido. Elige un archivo GPX válido con al menos dos puntos.");
    } finally {
      setLeyendo(false);
      trabajando(false);
    }
  }

  const recorrido = actual?.recorrido;
  const formato = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
  return <div className="space-y-4">
    <label className="block text-sm font-bold">
      Archivo GPX (hasta 10 MB)
      <input type="file" accept=".gpx,application/gpx+xml" disabled={leyendo}
        className="mt-1 block w-full text-sm file:mr-2 file:min-h-11 file:cursor-pointer file:rounded-pill file:border file:border-line-strong file:bg-card file:px-3 file:font-bold"
        onChange={(evento) => {
          const archivo = evento.currentTarget.files?.[0];
          evento.currentTarget.value = "";
          if (archivo) void importar(archivo);
        }} />
    </label>
    {leyendo && <p role="status">Leyendo el archivo…</p>}
    {aviso && <p role="alert" className="text-danger">{aviso}</p>}
    {recorrido && <>
      <p className="font-bold wrap-anywhere">{actual?.archivo}</p>
      <div className="grid items-center gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="size-40 rounded-field bg-mint p-3"><TrackShape track={recorrido.track} /></div>
        <dl className="grid gap-2 text-sm">
          <div><dt className="text-ink-soft">Distancia</dt><dd className="font-bold">{formato.format(recorrido.km)} km</dd></div>
          {recorrido.subidaM !== undefined && <div><dt className="text-ink-soft">Desnivel positivo</dt><dd className="font-bold">{formato.format(recorrido.subidaM)} m</dd></div>}
          {recorrido.altitudM !== undefined && <div><dt className="text-ink-soft">Altitud máxima</dt><dd className="font-bold">{formato.format(recorrido.altitudM)} m</dd></div>}
          {recorrido.minutos !== undefined && <div><dt className="text-ink-soft">Duración</dt><dd className="font-bold">{duracion(recorrido.minutos)}</dd></div>}
        </dl>
      </div>
      {recorrido.perfiles?.map((perfil, i) => <PerfilSubida key={i} perfil={perfil} />)}
    </>}
    <button className="btn btn-primary" type="button" disabled={!recorrido || leyendo}
      onClick={() => recorrido && confirmar(camposDe(recorrido))}>Confirmar recorrido</button>
  </div>;
}

interface OpcionRuta { id: string; ruta: CamposRuta }
function ListaRutas({ opciones, seleccion, elegir }: {
  opciones: OpcionRuta[]; seleccion?: string; elegir: (id: string) => void;
}) {
  return <fieldset className="min-w-0">
    <legend className="sr-only">Selecciona un recorrido</legend>
    {opciones.length ? <div className="max-h-96 divide-y divide-line overflow-y-auto">
      {opciones.map(({ id, ruta }) => <label key={id}
        className="flex min-h-12 cursor-pointer items-center gap-3 px-2 py-2 has-checked:bg-mint">
        <input type="radio" name="recorrido" className="accent-accent" checked={id === seleccion} onChange={() => elegir(id)} />
        <span className="min-w-0 wrap-anywhere">
          <strong className="block">{ruta.nombre}</strong>
          <span className="text-sm text-ink-soft">{[ruta.zona, ruta.fecha, ruta.km && `${ruta.km.replace(".", ",")} km`].filter(Boolean).join(" · ")}</span>
        </span>
      </label>)}
    </div> : <p className="text-ink-soft">Aquí aún no hay recorridos que puedas seleccionar.</p>}
  </fieldset>;
}

type SelectorProps = { seleccion?: string; elegir: (id: string) => void; confirmar: (ruta: CamposRuta) => void };
const PESTANAS = [["finalizadas", "Finalizadas"], ["guardadas", "Guardadas"]] as const;

export function Actividades({ seleccion, elegir, confirmar, tab, setTab }: SelectorProps & {
  tab: NonNullable<Borrador["pestanaActividad"]>; setTab: (tab: NonNullable<Borrador["pestanaActividad"]>) => void;
}) {
  const [grabaciones] = useDemo("actividades", GRABACIONES_INICIALES);
  const [planes] = usePlanes();
  const opciones = tab === "finalizadas" ? [...grabaciones, ...ACTIVIDADES].map((act) => {
    const ruta = catalogoPorId.get(act.ruta.id);
    return { id: `act:${act.id}`, ruta: camposDe({
      ...(ruta ? datosCatalogo(ruta) : { nombre: act.ruta.nombre, zona: act.ruta.zona }),
      fecha: act.fecha.slice(0, 10), km: act.km, subidaM: act.desnivelM, minutos: act.minutos,
    }) };
  }) : planes.map((plan) => {
    const ruta = catalogoPorId.get(plan.rutaId);
    return { id: `plan:${plan.id}`, ruta: camposDe({ ...(ruta && datosCatalogo(ruta)), nombre: plan.nombre, fecha: plan.fecha }) };
  });
  const ruta = opciones.find(({ id }) => id === seleccion)?.ruta;
  return <div className="space-y-4">
    <Segmentos titulo="Mis actividades" opciones={PESTANAS} valor={tab} elegir={setTab} />
    {tab === "finalizadas" && <DemoMarca>Actividades de ejemplo, incluidas las grabaciones simuladas</DemoMarca>}
    {tab === "guardadas" && <p className="text-sm text-ink-soft">Planes guardados en este navegador. Revisa los datos antes de publicar.</p>}
    <ListaRutas opciones={opciones} seleccion={seleccion} elegir={elegir} />
    <button type="button" className="btn btn-primary" disabled={!ruta} onClick={() => ruta && confirmar(ruta)}>Continuar</button>
  </div>;
}

export function BuscarRuta({ seleccion, elegir, confirmar, consulta, setConsulta }: SelectorProps & {
  consulta: string; setConsulta: (consulta: string) => void;
}) {
  const rutas = CATALOGO.filter(({ nombre, zona }) => coincide(nombre, consulta) || coincide(zona, consulta));
  const visibles = rutas.slice(0, 30);
  const ruta = visibles.find(({ id }) => id === seleccion);
  return <div className="space-y-4">
    <label className="block text-sm font-bold">
      Nombre o zona
      <input type="search" className="field mt-1 w-full" value={consulta} onChange={(e) => setConsulta(e.target.value)} />
    </label>
    {rutas.length > visibles.length && <p className="text-sm text-ink-soft">Se muestran 30 rutas. Afina la búsqueda para ver otras.</p>}
    <ListaRutas opciones={visibles.map((r) => ({ id: r.id, ruta: camposDe(datosCatalogo(r)) }))} seleccion={seleccion} elegir={elegir} />
    <button type="button" className="btn btn-primary" disabled={!ruta}
      onClick={() => ruta && confirmar(camposDe(datosCatalogo(ruta)))}>Continuar</button>
  </div>;
}
