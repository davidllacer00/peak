"use client";

import { hoy, marcarHecha, quitarHecha, useHechas, type Hecha } from "@/lib/hechas";

export function LaHeHecho({ ruta }: { ruta: Omit<Hecha, "id" | "fecha"> }) {
  const mias = useHechas().filter((h) => h.ruta === ruta.ruta);
  const deHoy = mias.find((h) => h.fecha === hoy());
  return <div className="flex flex-wrap items-center gap-2">
    <button type="button" className={`btn ${deHoy ? "btn-primary" : "btn-outline"}`} aria-pressed={Boolean(deHoy)}
      onClick={() => deHoy ? quitarHecha(deHoy.id) : marcarHecha(ruta)}>{deHoy ? "✓ Hecha hoy" : "La he hecho hoy"}</button>
    <p role="status" className="text-sm text-ink-soft">
      {mias.length > 0 && `La has hecho ${mias.length} ${mias.length === 1 ? "vez" : "veces"}.`}{deHoy && " Toca otra vez para quitar la de hoy."}
    </p>
  </div>;
}
