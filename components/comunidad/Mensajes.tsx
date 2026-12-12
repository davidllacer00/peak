"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { RUTAS_DEMO } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { CONVERSACIONES, coincide, idLocal, personasPorId, rutasPorId, type Mensaje } from "@/lib/demo/social";
import { Buscador, EnlaceRuta } from "./Controles";

const CONVERSACIONES_LEIDAS: string[] = [];
const SIN_MENSAJES: Mensaje[] = [];
const BANDEJA = "/comunidad/mensajes";

function Hilo({ conversacion }: { conversacion: (typeof CONVERSACIONES)[number] }) {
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
    const mensaje = { id: idLocal(), texto, ruta: ruta || undefined };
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

export function Mensajes() {
  const id = useSearchParams().get("c");
  const activa = CONVERSACIONES.find((conversacion) => conversacion.id === id);
  const [consulta, fijarConsulta] = useState("");
  const [leidas, fijarLeidas] = useDemo("comunidad:leidas", CONVERSACIONES_LEIDAS);
  const lista = useRef<HTMLHeadingElement>(null);
  const anterior = useRef<string | undefined>(undefined);
  const activaId = activa?.id;
  const conversaciones = CONVERSACIONES.filter(({ nombre, grupo }) => coincide(`${nombre} ${grupo ? "grupo" : "individual"}`, consulta));

  useEffect(() => {
    if (activaId) {
      fijarLeidas((actuales) => actuales.includes(activaId) ? actuales : [...actuales, activaId]);
    } else if (anterior.current) {
      lista.current?.focus();
    }
    anterior.current = activaId;
  }, [activaId, fijarLeidas]);

  return (
    <div className="ticket grid md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
      <section className={`min-w-0 space-y-3 p-4 md:block md:border-r md:border-line ${activa ? "hidden" : ""}`} aria-labelledby="titulo-conversaciones">
        <h2 ref={lista} tabIndex={-1} id="titulo-conversaciones" className="text-xl">Conversaciones</h2>
        <Buscador etiqueta="Buscar conversaciones" valor={consulta} cambiar={fijarConsulta} />
        {id && !activa && <p role="status" className="text-sm text-ink-soft">No encontramos esa conversación.</p>}
        {conversaciones.length === 0 && <p role="status" className="text-sm text-ink-soft">No hay conversaciones con esa búsqueda.</p>}
        <ul className="space-y-1">
          {conversaciones.map((conversacion) => {
            const pendientes = leidas.includes(conversacion.id) || activaId === conversacion.id ? 0 : conversacion.noLeidos;
            return (
              <li key={conversacion.id}>
                <Link href={`${BANDEJA}?c=${conversacion.id}`} scroll={false} aria-current={activaId === conversacion.id ? "page" : undefined}
                  className="flex min-h-11 items-center gap-2 rounded-field p-2 hover:bg-mint aria-[current=page]:bg-mint">
                  <Avatar nombre={conversacion.nombre} color={personasPorId.get(conversacion.id)?.color} />
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    <strong className="block text-sm">{conversacion.nombre}</strong>
                    <span className="text-xs text-ink-soft">{conversacion.grupo ? "Grupo" : "Individual"}</span>
                  </span>
                  {pendientes > 0 && (
                    <span className="badge shrink-0 px-2 py-1 text-xs font-bold">
                      {pendientes}<span className="sr-only"> {pendientes === 1 ? "mensaje sin leer" : "mensajes sin leer"}</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {activa ? <Hilo key={activa.id} conversacion={activa} /> : (
        <div className="hidden items-center justify-center gap-2 p-6 text-ink-soft md:flex">
          <Icono nombre="mensaje" /> Elige una conversación
        </div>
      )}
    </div>
  );
}
