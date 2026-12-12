"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { Foto } from "@/components/ui/Foto";
import { INICIOS } from "@/lib/catalogo";
import { RUTAS_DEMO } from "@/lib/demo/datos";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { useDemo } from "@/lib/demo/estado";
import { PUBLICACIONES, alternar, fechaCorta, idLocal, personasPorId, rutasPorId, type Publicacion } from "@/lib/demo/social";
import { EnlaceRuta, Seguir, enlaceRuta } from "./Controles";

const SIN_PUBLICACIONES: Publicacion[] = [];
const SIN_ME_GUSTA: string[] = [];
interface Comentario { id: string; texto: string }
const SIN_COMENTARIOS: Comentario[] = [];

function CopiarRuta({ id }: { id: string }) {
  const [copiado, fijarCopiado] = useState(false);
  const [enlaceManual, fijarEnlaceManual] = useState("");

  async function copiar() {
    const enlace = new URL(enlaceRuta(id), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(enlace);
      fijarCopiado(true);
      fijarEnlaceManual("");
    } catch {
      fijarCopiado(false);
      fijarEnlaceManual(enlace);
    }
  }

  return (
    <>
      <button type="button" className="chip min-h-11 gap-2 text-sm" onClick={copiar}>
        <Icono nombre="compartir" /> Copiar enlace
      </button>
      {copiado && <span role="status" className="text-sm text-accent">Enlace copiado</span>}
      {enlaceManual && (
        <label className="block w-full text-sm">
          Copia el enlace de forma manual
          <input className="field mt-1 w-full" readOnly value={enlaceManual}
            onFocus={(evento) => evento.currentTarget.select()} />
        </label>
      )}
    </>
  );
}

function Entrada({ publicacion, gustado, cambiarMeGusta }: {
  publicacion: Publicacion;
  gustado: boolean;
  cambiarMeGusta: () => void;
}) {
  const autor = publicacion.autor ? personasPorId.get(publicacion.autor) : undefined;
  const ruta = publicacion.ruta ? rutasPorId.get(publicacion.ruta) : undefined;
  const [comentarios, fijarComentarios] = useDemo(`comunidad:comentarios:${publicacion.id}`, SIN_COMENTARIOS);
  const [abierto, fijarAbierto] = useState(false);
  const [borrador, fijarBorrador] = useState("");
  const id = useId();

  function comentar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = borrador.trim();
    if (!texto) return;
    const comentario = { id: idLocal(), texto };
    fijarComentarios((actuales) => [...actuales, comentario]);
    fijarBorrador("");
  }

  return (
    <article className="ticket space-y-4 p-4 sm:p-6" aria-labelledby={`${id}-autor`}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar nombre={autor?.nombre ?? "Tú"} color={autor?.color} />
          <div className="min-w-0">
            <h2 id={`${id}-autor`} className="text-lg">{autor?.nombre ?? "Tú"}</h2>
            <p className="text-sm text-ink-soft">
              {autor ? "Perfil de ejemplo · " : "Publicación local · "}
              <time dateTime={publicacion.fecha}>{fechaCorta(publicacion.fecha)}</time>
            </p>
          </div>
        </div>
        {autor && <Seguir id={autor.id} nombre={autor.nombre} />}
      </header>
      <p className="whitespace-pre-wrap wrap-anywhere">{publicacion.texto}</p>
      {ruta && <EnlaceRuta ruta={ruta} ilustrado />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="chip min-h-11 gap-2 text-sm" aria-pressed={gustado} onClick={cambiarMeGusta}>
          <Icono nombre="corazon" lleno={gustado} /> Me gusta
        </button>
        <button type="button" className="chip min-h-11 gap-2 text-sm" aria-expanded={abierto} aria-controls={id}
          onClick={() => fijarAbierto(!abierto)}>
          <Icono nombre="mensaje" /> Comentarios ({comentarios.length})
        </button>
        {ruta && <CopiarRuta id={ruta.id} />}
      </div>
      <section id={id} hidden={!abierto} aria-label="Comentarios" className="space-y-3 border-t border-line pt-3">
        <ul className="space-y-2" aria-live="polite">
          {comentarios.map((comentario) => (
            <li key={comentario.id} className="rounded-field bg-mint p-3 wrap-anywhere">
              <strong className="block text-sm">Tú</strong>{comentario.texto}
            </li>
          ))}
        </ul>
        <form className="flex flex-wrap gap-2" onSubmit={comentar}>
          <label className="min-w-0 flex-[1_1_12rem]">
            <span className="sr-only">Tu comentario</span>
            <input className="field w-full" placeholder="Escribe un comentario" maxLength={240}
              value={borrador} onChange={(evento) => fijarBorrador(evento.target.value)} />
          </label>
          <button type="submit" className="btn btn-outline" disabled={!borrador.trim()}>Comentar</button>
        </form>
      </section>
    </article>
  );
}

function RutasDeEjemplo() {
  const { preferencias } = usePreferencias();
  const destacada = RUTAS_DEMO.find(({ zona }) => zona === "Penyagolosa");

  return <>
    <section className="relative min-w-0 overflow-hidden rounded-panel bg-house text-white" aria-labelledby="destacadas">
      <Foto nombre="penyagolosa" credito className="h-52 sm:h-64 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-4 pt-12 pb-16 sm:px-6">
        <h2 id="destacadas" className="text-xl text-white sm:text-2xl">
          {destacada ? <Link className="pointer-events-auto inline-flex min-h-11 items-center gap-2 hover:underline"
            href={enlaceRuta(destacada.id)} prefetch={false}>Rutas destacadas de ejemplo <Icono nombre="flecha" /></Link>
            : "Rutas destacadas de ejemplo"}
        </h2>
      </div>
    </section>
    <section className="min-w-0 space-y-2" aria-labelledby="rutas-entorno">
      <h2 id="rutas-entorno" className="text-lg">Rutas de tu entorno (ejemplo)</h2>
      <ul className="flex min-w-0 snap-x gap-3 overflow-x-auto pb-2">
        {RUTAS_DEMO.slice(0, 4).map((ruta) => <li key={ruta.id} className="w-40 shrink-0 snap-start sm:w-52">
          <Link href={enlaceRuta(ruta.id)} prefetch={false} className="ticket block overflow-hidden hover:underline">
            <Foto zona={ruta.zona} coordenada={INICIOS[ruta.id]} mini className="h-24 w-full sm:h-28" />
            <span className="block p-2 text-sm">
              <strong className="block leading-snug">{ruta.nombre}</strong>
              <span className="text-xs text-ink-soft">{ruta.zona} · {distancia(ruta.km, preferencias.unidades)}</span>
            </span>
          </Link>
        </li>)}
      </ul>
    </section>
  </>;
}

export function Novedades() {
  const [publicaciones] = useDemo("comunidad:publicaciones", SIN_PUBLICACIONES);
  const [meGusta, fijarMeGusta] = useDemo("comunidad:me-gusta", SIN_ME_GUSTA);
  return (
    <div className="min-w-0 space-y-5">
      <RutasDeEjemplo />
      <div className="mx-auto max-w-2xl space-y-5">
        {[...publicaciones, ...PUBLICACIONES].map((publicacion) => (
          <Entrada key={publicacion.id} publicacion={publicacion} gustado={meGusta.includes(publicacion.id)}
            cambiarMeGusta={() => fijarMeGusta((actual) => alternar(actual, publicacion.id))} />
        ))}
      </div>
    </div>
  );
}

/** El formulario de publicar. Vive en /publicar, donde lleva el «+» de la cabecera. */
export function Publicar() {
  const [, fijarPublicaciones] = useDemo("comunidad:publicaciones", SIN_PUBLICACIONES);
  const [borrador, fijarBorrador] = useState("");
  const [aviso, fijarAviso] = useState("");
  const [rutaElegida, fijarRutaElegida] = useState("");

  function publicar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = borrador.trim();
    if (!texto) return;
    const publicacion = { id: idLocal(), texto, fecha: new Date().toISOString(), ...(rutaElegida && { ruta: rutaElegida }) };
    fijarPublicaciones((actuales) => [publicacion, ...actuales]);
    fijarBorrador("");
    fijarRutaElegida("");
    fijarAviso("Publicación guardada.");
  }

  return (
    <form className="ticket space-y-3 p-4 sm:p-6" onSubmit={publicar}>
      <h2 className="text-xl"><label htmlFor="publicacion">¿Qué tal la ruta?</label></h2>
      <textarea id="publicacion" className="field w-full resize-y rounded-field py-3" rows={3}
        placeholder="Cuenta algo de tu salida" maxLength={320} value={borrador}
        onChange={(evento) => { fijarBorrador(evento.target.value); fijarAviso(""); }} />
      <label className="block text-sm font-bold">¿Qué ruta?
        <select className="field mt-1 w-full" value={rutaElegida} onChange={(evento) => fijarRutaElegida(evento.target.value)}>
          <option value="">Ninguna en concreto</option>
          {RUTAS_DEMO.map((ruta) => <option key={ruta.id} value={ruta.id}>{ruta.nombre}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Solo en este navegador · {borrador.length}/320</p>
        <button type="submit" className="btn btn-primary" disabled={!borrador.trim()}>Publicar</button>
      </div>
      <p role="status" className={aviso ? "text-sm text-accent" : "sr-only"}>{aviso}</p>
      {aviso && <Link href="/comunidad" prefetch={false} className="chip">Verla en Comunidad</Link>}
    </form>
  );
}
