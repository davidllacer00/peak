"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "../Logo";
import { Asistente, Gustos, Monte, Presentacion, useCampos } from "./Campos";

const PASOS = [
  ["Hola, soy Tío Pepe", "PEAK te busca ruta por la Comunitat Valenciana, mira el tiempo y te dice qué llevar. Cuéntame un poco de ti y afino."],
  ["¿Cómo andas?", "Con esto te pregunto menos y acierto más."],
  ["¿Qué te gusta?", "Para ordenar lo que te enseño."],
  ["¿Cómo te hablo?", "Se puede cambiar cuando quieras en Ajustes."],
] as const;

export function Bienvenida() {
  const campos = useCampos();
  const [paso, setPaso] = useState(0);
  const [titulo, texto] = PASOS[paso]!;
  const Paso = [Presentacion, Monte, Gustos, Asistente][paso]!;
  const ultimo = paso === PASOS.length - 1;

  if (!campos.listo) return <p role="status" className="p-6">Un momento…</p>;
  return <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:py-12">
    <div className="flex items-center justify-between gap-3">
      <ol aria-label={`Paso ${paso + 1} de ${PASOS.length}`} className="flex gap-1.5">
        {PASOS.map(([t], i) => <li key={t} aria-hidden="true" className={`h-2 rounded-full ${i <= paso ? "w-8 bg-accent" : "w-4 bg-line"}`} />)}
      </ol>
      <Link href="/" className="chip" onClick={() => campos.guardar({ completado: true })}>Omitir</Link>
    </div>
    <div className="flex items-start gap-4">
      <LogoMark className="size-14 shrink-0" />
      <div>
        <h1 className="text-3xl sm:text-4xl">{titulo}</h1>
        <p className="mt-2 text-lg text-ink-soft">{texto}</p>
      </div>
    </div>
    <div className="ticket p-5 sm:p-7"><Paso valor={campos.valor} guardar={campos.guardar} /></div>
    <div className="flex flex-wrap justify-between gap-3">
      <button type="button" className="btn btn-outline" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>Atrás</button>
      {ultimo
        ? <Link href="/" className="btn btn-primary" onClick={() => campos.guardar({ completado: true })}>Ver mis rutas</Link>
        : <button type="button" className="btn btn-primary" onClick={() => setPaso(paso + 1)}>Siguiente</button>}
    </div>
    <p className="text-sm text-ink-soft">Tus respuestas se guardan solo en este navegador. No se envían a nadie.</p>
  </div>;
}
