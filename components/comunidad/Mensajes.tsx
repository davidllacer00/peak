"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { Fila } from "@/components/ui/Fila";
import { RUTAS_DEMO } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { CHAT_PERSONAS, CONVERSACIONES, coincide, idLocal, personasPorId, rutasPorId, type Conversacion, type Mensaje } from "@/lib/demo/social";
import { Buscador, EnlaceRuta } from "./Controles";

const CONVERSACIONES_LEIDAS: string[] = [];
const CONVERSACIONES_NUEVAS: string[] = [];
const SIN_MENSAJES: Mensaje[] = [];
const BANDEJA = "/comunidad/mensajes";
const enlaceChat = (id: string) => `${BANDEJA}?c=${encodeURIComponent(id)}`;
const hora = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

function Hilo({ conversacion }: { conversacion: Conversacion }) {
  const [mensajes, fijarMensajes] = useDemo(`comunidad:mensajes:${conversacion.id}`, SIN_MENSAJES);
  const [borrador, fijarBorrador] = useState("");
  const [ruta, fijarRuta] = useState("");
  const cabecera = useRef<HTMLHeadingElement>(null);
  const historial = useRef<HTMLDivElement>(null);

  useEffect(() => { cabecera.current?.focus(); }, []);

  useEffect(() => {
    const lista = historial.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [mensajes.length]);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = borrador.trim();
    if (!texto && !ruta) return;
    const mensaje = { id: idLocal(), texto, ruta: ruta || undefined, fecha: new Date().toISOString() };
    fijarMensajes((actuales) => [...actuales, mensaje]);
    fijarBorrador("");
    fijarRuta("");
  }

  return (
    <section className="flex min-w-0 flex-col" aria-labelledby="nombre-conversacion">
      <header className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <Link href={BANDEJA} scroll={false} className="icon-btn md:hidden" aria-label="Volver a conversaciones">
          <Icono nombre="volver" />
        </Link>
        <Avatar nombre={conversacion.nombre} color={personasPorId.get(conversacion.id)?.color} />
        <div className="min-w-0">
          <h2 id="nombre-conversacion" tabIndex={-1} ref={cabecera} className="text-xl">{conversacion.nombre}</h2>
          <p className="text-sm text-ink-soft">{conversacion.grupo ? "Grupo de ejemplo" : "Perfil de ejemplo"}</p>
        </div>
      </header>
      <div ref={historial} role="log" aria-label="Historial de mensajes" tabIndex={0}
        className="h-[clamp(12rem,40dvh,26rem)] overflow-y-auto p-4">
        <ol className="space-y-3">
          {[...conversacion.mensajes, ...mensajes].map((mensaje) => {
            const remitente = mensaje.autor ? personasPorId.get(mensaje.autor) : undefined;
            const rutaEnviada = mensaje.ruta ? rutasPorId.get(mensaje.ruta) : undefined;
            return (
              <li key={mensaje.id} className={`w-fit max-w-[95%] space-y-1 rounded-field p-3 wrap-anywhere sm:max-w-[85%] ${remitente ? "bg-white" : "ml-auto bg-house text-white"}`}>
                <p className="text-xs font-bold">{remitente?.nombre ?? "Tú"}</p>
                {mensaje.texto && <p className="whitespace-pre-wrap">{mensaje.texto}</p>}
                {rutaEnviada && <EnlaceRuta ruta={rutaEnviada} />}
              </li>
            );
          })}
        </ol>
      </div>
      <form className="space-y-3 border-t border-line p-4" onSubmit={enviar}>
        <label className="block text-sm font-semibold">
          Compartir una ruta
          <select className="field mt-1 block w-full min-w-0 truncate" value={ruta} onChange={(evento) => fijarRuta(evento.target.value)}>
            <option value="">Elige una ruta</option>
            {RUTAS_DEMO.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <label className="min-w-0 flex-[1_1_10rem]">
            <span className="sr-only">Tu mensaje</span>
            <input className="field w-full" placeholder="Escribe un mensaje" value={borrador} maxLength={500}
              onChange={(evento) => fijarBorrador(evento.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={!borrador.trim() && !ruta}>Enviar</button>
        </div>
      </form>
    </section>
  );
}

function ConversacionFila({ conversacion, activa, pendiente }: {
  conversacion: Conversacion; activa: boolean; pendiente: number;
}) {
  const [mensajes] = useDemo(`comunidad:mensajes:${conversacion.id}`, SIN_MENSAJES);
  const ultimo = mensajes.at(-1) ?? conversacion.mensajes.at(-1);
  const remitente = ultimo?.autor ? personasPorId.get(ultimo.autor)?.nombre : "Tú";
  const ruta = ultimo?.ruta ? rutasPorId.get(ultimo.ruta) : undefined;
  const texto = ultimo?.texto || ruta?.nombre || "Ruta compartida";
  const tipo = conversacion.grupo ? "Grupo" : "Individual";

  return <Link href={enlaceChat(conversacion.id)} scroll={false} aria-current={activa ? "page" : undefined}
    className="fila gap-2 aria-[current=page]:bg-mint">
    <Avatar nombre={conversacion.nombre} color={personasPorId.get(conversacion.id)?.color} />
    <span className="min-w-0 flex-1 text-left">
      <strong className="block truncate text-sm">{conversacion.nombre} <span className="sr-only">· {tipo}</span></strong>
      <span className="block truncate text-xs text-ink-soft">
        {ultimo ? `${remitente ? `${remitente}: ` : ""}${texto}` : "Aún no hay mensajes"}
      </span>
    </span>
    <span className="flex shrink-0 flex-col items-end gap-1">
      {ultimo?.fecha && <time dateTime={ultimo.fecha} className="text-xs tabular-nums text-ink-soft">{hora.format(new Date(ultimo.fecha))}</time>}
      {pendiente > 0 && <span className="size-2 rounded-full bg-accent">
        <span className="sr-only">{pendiente} {pendiente === 1 ? "mensaje sin leer" : "mensajes sin leer"}</span>
      </span>}
    </span>
  </Link>;
}

export function Mensajes() {
  const router = useRouter();
  const id = useSearchParams().get("c");
  const existente = CONVERSACIONES.find((conversacion) => conversacion.id === id);
  const activa = existente ?? CHAT_PERSONAS.find((conversacion) => conversacion.id === id);
  const [consulta, fijarConsulta] = useState("");
  const [leidas, fijarLeidas] = useDemo("comunidad:leidas", CONVERSACIONES_LEIDAS);
  const [nuevas, fijarNuevas] = useDemo("comunidad:nuevas", CONVERSACIONES_NUEVAS);
  const lista = useRef<HTMLHeadingElement>(null);
  const anterior = useRef<string | undefined>(undefined);
  const selector = useRef<HTMLDetailsElement>(null);
  const activaId = activa?.id;
  const conversaciones = [
    ...CHAT_PERSONAS.filter(({ id }) =>
      (nuevas.includes(id) || id === activaId) && !CONVERSACIONES.some((conversacion) => conversacion.id === id)),
    ...CONVERSACIONES,
  ].filter(({ nombre, grupo }) => coincide(`${nombre} ${grupo ? "grupo" : "individual"}`, consulta));

  useEffect(() => {
    if (activaId) {
      fijarLeidas((actuales) => actuales.includes(activaId) ? actuales : [...actuales, activaId]);
      if (!existente) fijarNuevas((actuales) => actuales.includes(activaId) ? actuales : [...actuales, activaId]);
    } else if (anterior.current) {
      lista.current?.focus();
    }
    anterior.current = activaId;
  }, [activaId, existente, fijarLeidas, fijarNuevas]);

  function abrirChat(id: string) {
    if (selector.current) {
      selector.current.open = false;
      selector.current.querySelector("summary")?.focus();
    }
    fijarConsulta("");
    router.push(enlaceChat(id), { scroll: false });
  }

  return (
    <div className={`ticket grid min-w-0 ${activa ? "md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" : "max-w-3xl"}`}>
      <section className={`min-w-0 space-y-3 p-3 sm:p-4 ${activa ? "hidden md:block md:border-r md:border-line" : ""}`} aria-labelledby="titulo-conversaciones">
        <h2 ref={lista} tabIndex={-1} id="titulo-conversaciones" className="sr-only">Conversaciones</h2>
        <Buscador etiqueta="Buscar conversaciones" valor={consulta} cambiar={fijarConsulta} />
        {id && !activa && <p role="status" className="text-sm text-ink-soft">No encontramos esa conversación.</p>}
        {conversaciones.length === 0 && <p role="status" className="text-sm text-ink-soft">No hay conversaciones con esa búsqueda.</p>}
        <ul className="space-y-1">
          {conversaciones.map((conversacion) => <li key={conversacion.id}>
            <ConversacionFila conversacion={conversacion} activa={activaId === conversacion.id}
              pendiente={leidas.includes(conversacion.id) || activaId === conversacion.id ? 0 : conversacion.noLeidos} />
          </li>)}
        </ul>
        <details ref={selector} className="sticky bottom-20 z-10 ml-auto w-fit md:bottom-4"
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && selector.current?.open) {
              selector.current.open = false;
              selector.current.querySelector("summary")?.focus();
            }
          }}>
          <summary className="btn btn-primary grid size-12 cursor-pointer list-none place-items-center rounded-full p-0 shadow-lg [&::-webkit-details-marker]:hidden"
            aria-label="Nuevo mensaje">
            <Icono nombre="mensaje" />
          </summary>
          <div className="ticket absolute right-0 bottom-full mb-2 w-60 max-w-[calc(100vw-4.5rem)] space-y-2 bg-paper p-2 shadow-lg">
            <h3 className="px-2 text-sm">Nuevo mensaje</h3>
            <ul className="max-h-[45dvh] space-y-1 overflow-y-auto" aria-label="Personas de ejemplo">
              {CHAT_PERSONAS.map(({ id, nombre }) => <li key={id}>
                <Fila titulo={nombre} onClick={() => abrirChat(id)}
                  media={<Avatar nombre={nombre} color={personasPorId.get(id)?.color} className="size-8 text-xs" />} />
              </li>)}
            </ul>
          </div>
        </details>
      </section>
      {activa && <Hilo key={activa.id} conversacion={activa} />}
    </div>
  );
}
