"use client";

import Link from "next/link";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { useDemo } from "@/lib/demo/estado";
import { GRUPOS, alternar, personasPorId, rutasPorId } from "@/lib/demo/social";
import { EnlaceRuta } from "./Controles";

const SIN_GRUPOS: string[] = [];

export function Grupos() {
  const [grupos, fijarGrupos] = useDemo("comunidad:grupos", SIN_GRUPOS);

  return (
    <ol className="space-y-5">
      {GRUPOS.map((grupo) => {
        const unido = grupos.includes(grupo.id);
        const ruta = grupo.ruta ? rutasPorId.get(grupo.ruta) : undefined;
        const miembros = grupo.miembros.flatMap((id) => personasPorId.get(id) ?? []);

        return (
          <li key={grupo.id} className="ticket grid gap-5 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <section className="min-w-0" aria-labelledby={`grupo-${grupo.id}`}>
              <h2 id={`grupo-${grupo.id}`} className="text-2xl">{grupo.nombre}</h2>
              <p className="mt-2 text-ink-soft">{grupo.descripcion}</p>
              <details className="my-2">
                <summary className="min-h-11 cursor-pointer py-3 font-semibold">{miembros.length + Number(unido)} miembros</summary>
                <ul className="space-y-1 pb-2 text-sm">
                  {miembros.map((persona) => (
                    <li key={persona.id} className="flex items-center gap-2">
                      <Avatar nombre={persona.nombre} color={persona.color} className="size-7 text-xs" />
                      {persona.nombre}
                    </li>
                  ))}
                  {unido && <li className="flex items-center gap-2"><Avatar nombre="Tú" className="size-7 text-xs" /> Tú</li>}
                </ul>
              </details>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="chip text-sm" aria-pressed={unido}
                  aria-label={unido ? `Salir del grupo ${grupo.nombre}` : `Unirme a ${grupo.nombre}`} onClick={() => fijarGrupos((actual) => alternar(actual, grupo.id))}>
                  {unido ? "Salir del grupo" : "Unirme"}
                </button>
                <Link className="chip gap-2 text-sm" href={`/comunidad/mensajes?c=${grupo.id}`}>
                  <Icono nombre="mensaje" /> Abrir chat
                </Link>
              </div>
            </section>
            <section className="min-w-0 space-y-2 rounded-field bg-white/70 p-3 sm:p-4" aria-label="Próxima salida">
              <h3 className="eyebrow">Próxima salida</h3>
              <p className="font-semibold">{grupo.salida}</p>
              {ruta && <EnlaceRuta ruta={ruta} />}
            </section>
          </li>
        );
      })}
    </ol>
  );
}
