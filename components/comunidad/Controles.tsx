"use client";

import Link from "next/link";
import { Icono } from "@/components/iconos";
import { type RutaDemo } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { alternar } from "@/lib/demo/social";
import { usePreferencias } from "@/lib/preferencias";
import { distancia } from "@/lib/unidades";

const SIN_SEGUIR: string[] = [];

export function Seguir({ id, nombre }: { id: string; nombre: string }) {
  const [seguidos, fijar] = useDemo("comunidad:seguidos", SIN_SEGUIR);
  const seguido = seguidos.includes(id);

  return (
    <button type="button" className="chip text-sm" aria-label={seguido ? `Siguiendo a ${nombre}. Dejar de seguir` : `Seguir a ${nombre}`} aria-pressed={seguido}
      onClick={() => fijar((actual) => alternar(actual, id))}>
      {seguido ? "Siguiendo" : "Seguir"}
    </button>
  );
}

export function Buscador({ etiqueta, valor, cambiar }: { etiqueta: string; valor: string; cambiar: (valor: string) => void }) {
  return (
    <label className="relative block min-w-0">
      <span className="sr-only">{etiqueta}</span>
      <span className="pointer-events-none absolute top-3.5 left-3.5 text-ink-soft"><Icono nombre="buscar" /></span>
      <input type="search" className="field w-full pl-10" placeholder={etiqueta} value={valor}
        onChange={(evento) => cambiar(evento.target.value)} />
    </label>
  );
}

export const enlaceRuta = (id: string) => `/rutas/${encodeURIComponent(id)}`;

export function EnlaceRuta({ ruta, ilustrado = false }: { ruta: RutaDemo; ilustrado?: boolean }) {
  const { preferencias } = usePreferencias();

  return (
    <Link href={enlaceRuta(ruta.id)} prefetch={false}
      className={`flex min-h-11 items-center gap-3 rounded-field px-3 py-2 text-ink hover:underline ${ilustrado ? "min-h-36 items-end bg-linear-to-br from-(--tint-cielo) via-(--tint-lila) to-(--tint-salvia) p-4" : "bg-mint"}`}>
      <Icono nombre="rutas" />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <strong className="block leading-snug">{ruta.nombre}</strong>
        <span className="text-sm text-ink-soft">{ruta.zona} · {distancia(ruta.km, preferencias.unidades)} · +{ruta.desnivelM} m</span>
      </span>
      <Icono nombre="flecha" />
    </Link>
  );
}
