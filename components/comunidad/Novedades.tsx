"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Icono } from "@/components/iconos";
import { Foto } from "@/components/ui/Foto";
import { INICIOS } from "@/lib/catalogo";
import { RUTAS_DEMO } from "@/lib/demo/datos";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { useDemo } from "@/lib/demo/estado";
import { PUBLICACIONES, alternar, idLocal, personasPorId, rutasPorId, type Publicacion } from "@/lib/demo/social";
import { CLAVE_PUBLICACIONES } from "@/lib/demo/publicar";
import { CabeceraPublicacion, ContenidoPublicacion } from "./publicar/TarjetaPublicacion";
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
    <article id={publicacion.id} className="ticket scroll-mt-24 space-y-4 p-4 sm:p-6" aria-labelledby={`${id}-autor`}>
      <CabeceraPublicacion publicacion={publicacion} id={`${id}-autor`} nombre={autor?.nombre} color={autor?.color}
        accion={autor && <Seguir id={autor.id} nombre={autor.nombre} />} />
      <ContenidoPublicacion publicacion={publicacion} />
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
            <Foto ruta={ruta.id} zona={ruta.zona} coordenada={INICIOS[ruta.id]} mini className="h-24 w-full sm:h-28" />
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
  const [publicaciones, , listo] = useDemo(CLAVE_PUBLICACIONES, SIN_PUBLICACIONES);
  useEffect(() => {
    if (!listo) return;
    function irAPublicacion() {
      const id = window.location.hash.slice(1);
      const destino = id ? document.getElementById(id) : null;
      if (destino instanceof HTMLElement) destino.scrollIntoView({ block: "start" });
    }
    const cuadro = requestAnimationFrame(irAPublicacion);
    window.addEventListener("hashchange", irAPublicacion);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("hashchange", irAPublicacion);
    };
  }, [listo]);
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
