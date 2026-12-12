"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

export const AREAS = {
  explorar: [["/rutas", "Rutas"], ["/rutas?favoritas=1", "Favoritas"], ["/planificar", "Planificar"], ["/comparar", "Comparar"]],
  actividad: [["/actividad", "Resumen"], ["/actividad/grabar", "Grabar"], ["/actividad/navegar", "Navegar"], ["/actividad/descargas", "Descargas"]],
  comunidad: [["/comunidad", "Novedades"], ["/comunidad/senderistas", "Senderistas"], ["/comunidad/grupos", "Grupos"], ["/comunidad/mensajes", "Mensajes"]],
  mipeak: [["/cuenta", "Viajes"], ["/perfil", "Perfil"], ["/logros", "Logros"], ["/ajustes", "Ajustes"], ["/que-es", "¿Qué es PEAK?"]],
} as const;
export type Area = keyof typeof AREAS;

function Lista({ area, actual }: { area: Area; actual?: string }) {
  const nav = useRef<HTMLElement>(null);
  // En pantallas estrechas, que la pestaña actual no quede cortada.
  useEffect(() => {
    const barra = nav.current, activa = barra?.querySelector("[aria-current]");
    if (barra && activa) barra.scrollLeft += activa.getBoundingClientRect().right - barra.getBoundingClientRect().right + 8;
  }, [actual]);
  return <nav ref={nav} aria-label="Secciones" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
    {AREAS[area].map(([href, texto]) => <Link key={href} href={href} prefetch={false} aria-current={href === actual ? "page" : undefined}
      className="chip shrink-0 aria-[current=page]:!border-accent aria-[current=page]:!bg-accent aria-[current=page]:!text-white">{texto}</Link>)}
  </nav>;
}

function Actual({ area }: { area: Area }) {
  const ruta = usePathname();
  const favoritas = useSearchParams().get("favoritas") === "1";
  return <Lista area={area} actual={ruta === "/rutas" && favoritas ? "/rutas?favoritas=1" : ruta} />;
}

export function AreaTabs({ area }: { area: Area }) {
  return <Suspense fallback={<Lista area={area} />}><Actual area={area} /></Suspense>;
}
