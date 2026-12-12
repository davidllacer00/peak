"use client";

import { useState } from "react";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { PERSONAS } from "@/lib/demo/datos";
import { coincide } from "@/lib/demo/social";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";
import { Buscador, Seguir } from "./Controles";

export function Senderistas() {
  const [consulta, fijarConsulta] = useState("");
  const [seleccion, fijarSeleccion] = useState(PERSONAS[0]?.id);
  const { preferencias } = usePreferencias();
  const personas = PERSONAS.filter(({ nombre, zona }) => coincide(`${nombre} ${zona}`, consulta));
  const perfil = personas.find(({ id }) => id === seleccion) ?? personas[0];

  return (
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="ticket min-w-0 space-y-3 p-4 sm:p-6" aria-label="Directorio de senderistas">
        <Buscador etiqueta="Buscar por nombre o zona" valor={consulta} cambiar={fijarConsulta} />
        <p role="status" className="text-sm text-ink-soft">
          {personas.length ? `${personas.length} ${personas.length === 1 ? "perfil" : "perfiles"}` : "No encontramos perfiles con esa búsqueda."}
        </p>
        <ul className="divide-y divide-line">
          {personas.map((persona) => (
            <li key={persona.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
              <button type="button" className="flex min-h-11 min-w-0 flex-[1_1_9rem] items-center gap-2 rounded-field p-2 text-left hover:bg-mint aria-pressed:bg-mint"
                aria-pressed={perfil?.id === persona.id} aria-controls="perfil-senderista"
                onClick={() => fijarSeleccion(persona.id)}>
                <Avatar nombre={persona.nombre} color={persona.color} />
                <span className="min-w-0 wrap-anywhere">
                  <strong className="block">{persona.nombre}</strong>
                  <span className="block text-sm text-ink-soft">{persona.zona}</span>
                </span>
              </button>
              <Seguir id={persona.id} nombre={persona.nombre} />
            </li>
          ))}
        </ul>
      </section>
      {perfil && (
        <section id="perfil-senderista" className="ticket min-w-0 p-4 sm:p-6" aria-labelledby="nombre-perfil">
          <div aria-live="polite">
            <div className="rounded-field bg-linear-to-br from-(--tint-salvia) to-(--tint-cielo) p-4">
              <Avatar nombre={perfil.nombre} color={perfil.color} className="size-16 text-xl" />
            </div>
            <p className="eyebrow mt-4">Perfil de ejemplo</p>
            <h2 id="nombre-perfil" className="mt-1 text-2xl">{perfil.nombre}</h2>
            <p className="mt-2">{perfil.lema}</p>
            <p className="mt-2 flex items-center gap-1 text-sm text-ink-soft"><Icono nombre="punto" /> {perfil.zona}</p>
            <dl className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-field bg-mint p-3"><dt className="text-sm">Rutas</dt><dd className="font-bold">{perfil.rutas}</dd></div>
              <div className="rounded-field bg-mint p-3"><dt className="text-sm">Distancia</dt><dd className="font-bold">{distancia(perfil.km, preferencias.unidades)}</dd></div>
            </dl>
          </div>
          <div className="mt-4"><Seguir id={perfil.id} nombre={perfil.nombre} /></div>
        </section>
      )}
    </div>
  );
}
