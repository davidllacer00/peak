"use client";

import { cambiarFavorita, useFavoritas } from "@/lib/peak/favoritas";
import { Icono } from "./iconos";

export function Favorita({ id, nombre }: { id: string; nombre: string }) {
  const guardada = useFavoritas().includes(id);
  return <button type="button" className="icon-btn" aria-label={`Guardar ${nombre} en favoritas`} aria-pressed={guardada}
    onClick={() => cambiarFavorita(id)}><Icono nombre="corazon" lleno={guardada} /></button>;
}
