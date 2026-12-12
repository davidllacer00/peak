"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

export const AREAS = {
  explorar: [["/rutas", "Rutas"], ["/planificar", "Planificar"], ["/comparar", "Comparar"]],
  // Actividad no tiene pestañas: abre directamente la grabación.
  actividad: [],
  comunidad: [["/comunidad", "Novedades"], ["/comunidad/senderistas", "Senderistas"], ["/comunidad/grupos", "Grupos"]],
  // Mensajes va por libre: se abre desde la cabecera, sin pestañas.
  mensajes: [],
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
  return <nav ref={nav} aria-label="Secciones" className="segmentos">
    {AREAS[area].map(([href, texto]) => <Link key={href} href={href} prefetch={false} aria-current={href === actual ? "page" : undefined}>{texto}</Link>)}
  </nav>;
}

function Actual({ area }: { area: Area }) {
  const ruta = usePathname();
  const favoritas = useSearchParams().get("favoritas") === "1";
  // Favoritas tiene su sitio propio: allí no hay pestañas de Explorar.
  if (ruta === "/rutas" && favoritas) return null;
  return <Lista area={area} actual={ruta} />;
}

export function AreaTabs({ area }: { area: Area }) {
  if (!AREAS[area].length) return null;
  return <Suspense fallback={<Lista area={area} />}><Actual area={area} /></Suspense>;
}
