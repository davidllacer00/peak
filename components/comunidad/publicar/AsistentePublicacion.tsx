"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/iconos";
import { DemoMarca } from "@/components/ui/DemoMarca";
import { PREFIJO_DEMO, useDemo } from "@/lib/demo/estado";
import { borrarMedios, guardarMedio, reducirImagen } from "@/lib/demo/medios-publicacion";
import {
  camposDe, CLAVE_BORRADOR, CLAVE_PUBLICACIONES, MAX_MEDIOS, MAX_VIDEO, moverMedio, nuevoBorrador,
  pasosDe, prepararPublicacion, resumenRecorrido, validarExperiencia, validarRuta, VISIBILIDADES,
  type Borrador, type CamposRuta, type MedioPublicacion, type Origen, type Paso,
} from "@/lib/demo/publicar";
import { idLocal, type Publicacion } from "@/lib/demo/social";
import { borrarLocal } from "@/lib/local";
import { EditarExperiencia, EditarRuta } from "./Formularios";
import { EditarMedios } from "./Medios";
import { Actividades, BuscarRuta, ElegirOrigen, ImportarGpx, ORIGENES } from "./OrigenRuta";
import { CabeceraPublicacion, ContenidoPublicacion } from "./TarjetaPublicacion";

const TITULOS: Record<Paso, string> = {
  ...ORIGENES, origen: "¿Qué ruta has hecho?", datos: "Datos del recorrido", experiencia: "Tu experiencia",
  media: "Fotos y vídeos", vista: "Vista previa", creada: "¡Publicación creada!",
};
const VACIO = nuevoBorrador();
const SIN_PUBLICACIONES: Publicacion[] = [];
const ERROR_BORRADOR = "No se pudo guardar el borrador. Comprueba el espacio y los permisos de almacenamiento del navegador.";

export function AsistentePublicacion() {
  const [guardado, fijarBorrador, listo] = useDemo<Borrador | null>(CLAVE_BORRADOR, null, true);
  const [publicaciones, fijarPublicaciones] = useDemo(CLAVE_PUBLICACIONES, SIN_PUBLICACIONES, true);
  const [iniciado, setIniciado] = useState(false);
  const [resultadoFinal, setResultadoFinal] = useState<{ publicacion: Publicacion; origen?: Origen }>();
  const creada = resultadoFinal?.publicacion;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const encabezado = useRef<HTMLHeadingElement>(null);

  const borrador = guardado ?? VACIO;
  const recuperar = Boolean(guardado && !iniciado);
  const paso = creada ? "creada" : recuperar ? "origen" : borrador.paso;
  const pasos = pasosDe(resultadoFinal?.origen ?? borrador.origen);
  const indice = pasos.indexOf(paso);
  const titulo = recuperar ? "Tienes un borrador" : TITULOS[paso];

  useEffect(() => {
    if (listo) encabezado.current?.focus();
  }, [titulo, listo]);

  function guardar(cambios: Partial<Borrador>) {
    setError("");
    setAviso("");
    try {
      fijarBorrador((actual) => ({ ...(actual ?? VACIO), ...cambios }));
      return true;
    } catch {
      setError(ERROR_BORRADOR);
      return false;
    }
  }

  function elegirOrigen(origen: Origen) {
    const siguiente = origen === "manual" ? "datos" : origen;
    const cambios = borrador.origen === origen ? {} : {
      ruta: camposDe(), seleccion: undefined, fuenteConfirmada: undefined, gpx: undefined,
    };
    if (guardar({ ...cambios, origen, paso: siguiente })) setIniciado(true);
  }

  function confirmarRuta(ruta: CamposRuta) {
    const fuente = paso === "gpx" ? "gpx" : borrador.seleccion;
    guardar({ ruta: borrador.fuenteConfirmada === fuente ? borrador.ruta : ruta, fuenteConfirmada: fuente, paso: "datos" });
  }

  function continuar() {
    const dato = paso === "datos" ? validarRuta(borrador.ruta) : undefined;
    const problema = typeof dato === "string" ? dato : paso === "experiencia" ? validarExperiencia(borrador.experiencia) : undefined;
    if (problema) setError(problema);
    else guardar({ paso: pasos[indice + 1] });
  }

  async function agregar(archivos: File[]) {
    setOcupado(true);
    setError("");
    const medios = [...borrador.medios];
    const problemas: string[] = [];
    for (const archivo of archivos) {
      if (medios.length >= MAX_MEDIOS) { problemas.push("Ya tienes 10 archivos."); break; }
      const imagen = archivo.type.startsWith("image/");
      const video = archivo.type.startsWith("video/");
      if (!imagen && !video) { problemas.push(`${archivo.name}: elige una foto o un vídeo.`); continue; }
      if (video && archivo.size > MAX_VIDEO) { problemas.push(`${archivo.name}: supera los 50 MB.`); continue; }
      const medio: MedioPublicacion = { id: idLocal(), nombre: archivo.name, tipo: imagen ? "imagen" : "video" };
      try {
        const blob = imagen ? await reducirImagen(archivo) : archivo;
        await guardarMedio(medio.id, blob);
        if (!guardar({ medios: [...medios, medio] })) {
          await borrarMedios([medio.id]);
          problemas.push(ERROR_BORRADOR);
          break;
        }
        medios.push(medio);
      } catch {
        problemas.push(`No se pudo guardar ${archivo.name}. Revisa el formato y el espacio disponible, o prueba con otro navegador.`);
      }
    }
    setError(problemas.join(" "));
    setOcupado(false);
  }

  async function quitar(id: string) {
    setOcupado(true);
    // Primero se actualiza la referencia persistida; si falla el borrado se recupera.
    if (guardar({ medios: borrador.medios.filter((medio) => medio.id !== id) })) {
      try {
        await borrarMedios([id]);
      } catch {
        guardar({ medios: borrador.medios });
        setError("No se pudo quitar el archivo de este navegador.");
      }
    }
    setOcupado(false);
  }

  function borrarBorrador() {
    borrarLocal(PREFIJO_DEMO + CLAVE_BORRADOR);
  }

  async function descartar() {
    setOcupado(true);
    setError("");
    try {
      const publicados = new Set(publicaciones.flatMap((p) => p.medios?.map(({ id }) => id) ?? []));
      await borrarMedios(borrador.medios.filter(({ id }) => !publicados.has(id)).map(({ id }) => id));
      borrarBorrador();
    } catch {
      setError("No se pudieron borrar los archivos del borrador. Vuelve a intentarlo.");
    } finally {
      setOcupado(false);
    }
  }

  function publicar() {
    const resultado = prepararPublicacion(borrador, idLocal(), new Date().toISOString());
    if (typeof resultado === "string") {
      setError(resultado);
      return;
    }
    try {
      fijarPublicaciones((actuales) => [resultado, ...actuales]);
      setResultadoFinal({ publicacion: resultado, origen: borrador.origen });
      setError("");
      setAviso("");
      borrarBorrador();
    } catch {
      setError("No se pudo guardar la publicación. Revisa el espacio disponible en este navegador.");
    }
  }

  const seleccion = { seleccion: borrador.seleccion, elegir: (id: string) => guardar({ seleccion: id }), confirmar: confirmarRuta };
  const previa = paso === "vista" ? prepararPublicacion(borrador, "vista-previa", new Date().toISOString()) : undefined;

  return <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-8">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {indice > 0 && !creada && !recuperar
          ? <button className="icon-btn" type="button" aria-label="Volver al paso anterior" disabled={ocupado}
            onClick={() => guardar({ paso: pasos[indice - 1] })}><Icono nombre="volver" /></button>
          : <Link className="icon-btn" href="/comunidad" prefetch={false} aria-label="Volver a Comunidad"><Icono nombre="volver" /></Link>}
        <h1 className="text-2xl sm:text-3xl">Crear publicación</h1>
      </div>
      <DemoMarca>Solo en este navegador</DemoMarca>
    </header>
    {listo && <>
      {!recuperar && <div role="progressbar" aria-label="Progreso de la publicación"
        aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={indice + 1}
        className="flex gap-1.5">
        {pasos.map((p, i) => <span key={p}
          className={`h-1.5 flex-1 rounded-pill ${i <= indice ? "bg-accent" : "bg-line-strong/40"}`} />)}
      </div>}
      <section className="ticket space-y-4 p-4 sm:p-6" aria-labelledby="paso-publicacion">
        <h2 ref={encabezado} tabIndex={-1} id="paso-publicacion" className="scroll-mt-24 text-2xl sm:text-3xl">{titulo}</h2>
        {recuperar ? <>
          <p>Tu publicación sigue guardada en este navegador.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => setIniciado(true)}>Continuar borrador</button>
            <button type="button" className="btn btn-outline" disabled={ocupado} onClick={() => void descartar()}>Descartar</button>
          </div>
        </> : <>
          {paso === "origen" && <ElegirOrigen elegir={elegirOrigen} />}
          {paso === "gpx" && <ImportarGpx actual={borrador.gpx} actualizar={(gpx) => guardar({ gpx, fuenteConfirmada: undefined })}
            confirmar={confirmarRuta} trabajando={setOcupado} />}
          {paso === "actividades" && <Actividades {...seleccion} tab={borrador.pestanaActividad ?? "finalizadas"}
            setTab={(pestanaActividad) => guardar({ pestanaActividad })} />}
          {paso === "catalogo" && <BuscarRuta {...seleccion} consulta={borrador.consulta ?? ""}
            setConsulta={(consulta) => guardar({ consulta })} />}
          {paso === "datos" && <EditarRuta ruta={borrador.ruta} cambiar={(ruta) => guardar({ ruta })} continuar={continuar} />}
          {paso === "experiencia" && <EditarExperiencia borrador={borrador} cambiar={(experiencia) => guardar({ experiencia })} continuar={continuar} />}
          {paso === "media" && <EditarMedios medios={borrador.medios} ocupado={ocupado} agregar={(f) => void agregar(f)}
            quitar={(id) => void quitar(id)} mover={(desde, hasta) => guardar({ medios: moverMedio(borrador.medios, desde, hasta) })}
            continuar={continuar} />}
          {previa && (typeof previa === "string" ? <p role="alert" className="text-danger">{previa}</p> : <>
            <article aria-label="Así se verá tu publicación" className="space-y-4 border-b border-line pb-4">
              <CabeceraPublicacion publicacion={previa} vista />
              <ContenidoPublicacion publicacion={previa} />
            </article>
            <label className="block text-sm font-bold">Visibilidad
              <select className="field mt-1 w-full" value={borrador.visibilidad}
                onChange={(e) => guardar({ visibilidad: e.target.value as Borrador["visibilidad"] })}>
                {VISIBILIDADES.map((visibilidad) => <option key={visibilidad}>{visibilidad}</option>)}
              </select>
            </label>
            <p className="text-sm text-ink-soft">En esta prueba no se envía nada. Solo puedes ver la publicación en este navegador, con cualquier opción de visibilidad.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline"
                onClick={() => { if (guardar({ paso: "vista" })) setAviso("Borrador guardado en este navegador."); }}>Guardar borrador</button>
              <button type="button" className="btn btn-primary" onClick={publicar}>Publicar en la comunidad</button>
            </div>
          </>)}
          {creada && <>
            <p>Tu publicación está guardada en este navegador.</p>
            <p className="text-lg font-bold wrap-anywhere">{creada.titulo}</p>
            {creada.recorrido && <p className="text-sm text-ink-soft wrap-anywhere">{resumenRecorrido(creada.recorrido)}</p>}
            <p className="text-sm">Valoración: {creada.valoracion}/5 · {creada.visibilidad}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/comunidad#${creada.id}`} prefetch={false} className="btn btn-primary">Ver publicación</Link>
              <button type="button" className="btn btn-outline" onClick={() => setResultadoFinal(undefined)}>Publicar otra ruta</button>
            </div>
          </>}
        </>}
        {error && <p role="alert" className="text-sm text-danger wrap-anywhere">{error}</p>}
        {aviso && <p role="status" className="text-sm text-accent">{aviso}</p>}
      </section>
    </>}
  </div>;
}
