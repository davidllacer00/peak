"use client";

import Link from "next/link";
import { useState } from "react";
import { FOTOS } from "@/lib/fotos-fijas";
import { Icono } from "../iconos";
import { LogoMark } from "../Logo";
import { Foto } from "../ui/Foto";
import { Asistente, Gustos, Monte, Presentacion, useCampos } from "./Campos";

const PASOS = [
  ["Hola, soy Tío Pepe", "PEAK te busca ruta por la Comunitat Valenciana, mira el tiempo y te dice qué llevar. Cuéntame un poco de ti y afino."],
  ["¿Cómo andas?", "Con esto te pregunto menos y acierto más."],
  ["¿Qué te gusta?", "Para ordenar lo que te enseño."],
  ["¿Cómo te hablo?", "Se puede cambiar cuando quieras en Ajustes."],
] as const;

export function Bienvenida() {
  const campos = useCampos();
  // 0 es la portada; del 1 en adelante, las preguntas.
  const [paso, setPaso] = useState(0);
  const terminar = () => campos.guardar({ completado: true });
  const puntos = (claro: boolean) => <ol aria-label={`Paso ${paso + 1} de ${PASOS.length + 1}`} className="flex justify-center gap-1.5">
    {Array.from({ length: PASOS.length + 1 }, (_, i) => <li key={i} aria-hidden="true" className={`size-2 rounded-full ${i === paso ? (claro ? "bg-white" : "bg-accent") : claro ? "bg-white/40" : "bg-line-strong/40"}`} />)}
  </ol>;

  if (!paso) return <div className="pantalla-completa relative isolate flex min-h-dvh flex-col bg-house text-white">
    <Foto nombre="penyagolosa" className="!absolute inset-0 -z-10" />
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/30" />
    <p className="flex items-center gap-2 p-6 text-2xl font-extrabold"><LogoMark className="size-10" /> PEAK</p>
    <div className="mx-auto mt-auto w-full max-w-xl space-y-5 p-6 pb-10">
      <h1 className="text-5xl !text-white sm:text-6xl">Encuentra tu ruta perfecta</h1>
      <p className="max-w-sm text-lg">Descubre, planifica y prepara rutas por la Comunitat Valenciana con Tío Pepe.</p>
      {puntos(true)}
      <button type="button" className="btn w-full !border-white !bg-white !text-brand" onClick={() => setPaso(1)}>Empezar</button>
      <div className="flex flex-wrap items-center justify-center gap-x-6">
        <Link href="/cuenta" prefetch={false} className="inline-flex min-h-11 items-center font-bold underline" onClick={terminar}>Ya tengo cuenta</Link>
        <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center underline" onClick={terminar}>Omitir</Link>
      </div>
      <p className="text-right text-xs"><a className="underline" href={FOTOS.penyagolosa.archivo}>Foto: {FOTOS.penyagolosa.autor} · {FOTOS.penyagolosa.licencia}</a></p>
    </div>
  </div>;

  const [titulo, texto] = PASOS[paso - 1]!;
  const Paso = [Presentacion, Monte, Gustos, Asistente][paso - 1]!;
  const ultimo = paso === PASOS.length;

  return <div className="pantalla-completa mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-5 px-4 py-6">
    <div className="flex items-center justify-between gap-3">
      <button type="button" className="icon-btn" aria-label="Atrás" onClick={() => setPaso(paso - 1)}><Icono nombre="volver" /></button>
      {puntos(false)}
      <Link href="/" prefetch={false} className="chip" onClick={terminar}>Omitir</Link>
    </div>
    <div>
      <h1 className="text-3xl sm:text-4xl">{titulo}</h1>
      <p className="mt-2 text-lg text-ink-soft">{texto}</p>
    </div>
    {!campos.listo ? <p role="status">Un momento…</p> : <div className="ticket p-5 sm:p-7"><Paso valor={campos.valor} guardar={campos.guardar} /></div>}
    <div className="mt-auto space-y-3">
      {ultimo
        ? <Link href="/" prefetch={false} className="btn btn-primary w-full" onClick={terminar}>Ver mis rutas</Link>
        : <button type="button" className="btn btn-primary w-full" onClick={() => setPaso(paso + 1)}>Siguiente</button>}
      <p className="text-center text-sm text-ink-soft">Sin cuenta, tus respuestas se quedan en este navegador. Si entras con tu cuenta, se guardan también en ella.</p>
    </div>
  </div>;
}
