"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AVATARES, usePreferencias } from "@/lib/preferencias";
import { Avatar } from "./ui/Avatar";
import { Suspense } from "react";
import { Logo } from "./Logo";
import { Icono, type NombreIcono } from "./iconos";

const AREAS: { href: string; texto: string; icono: NombreIcono; rutas: string[] }[] = [
  { href: "/", texto: "Para ti", icono: "inicio", rutas: ["/"] },
  { href: "/rutas", texto: "Explorar", icono: "brujula", rutas: ["/rutas", "/planificar", "/comparar"] },
  { href: "/actividad", texto: "Actividad", icono: "actividad", rutas: ["/actividad"] },
  { href: "/comunidad", texto: "Comunidad", icono: "comunidad", rutas: ["/comunidad"] },
  { href: "/perfil", texto: "Mi perfil", icono: "cuenta", rutas: ["/cuenta", "/perfil", "/logros", "/ajustes", "/demo", "/bienvenida", "/que-es"] },
];
/** Accesos directos que solo caben en la barra lateral de escritorio. */
const ATAJOS: { href: string; texto: string; icono: NombreIcono }[] = [
  { href: "/actividad/descargas", texto: "Descargas", icono: "descarga" },
  { href: "/rutas?favoritas=1", texto: "Favoritas", icono: "corazon" },
  { href: "/que-es", texto: "¿Qué es PEAK?", icono: "info" },
];

const dentro = (ruta: string, base: string) => base === "/" ? ruta === "/" : ruta === base || ruta.startsWith(`${base}/`);

function Menu({ ruta }: { ruta?: string }) {
  return <>
    <nav aria-label="Principal" className="app-nav">
      {AREAS.map((a) => <Link key={a.href} href={a.href} prefetch={false} aria-current={ruta && ruta !== "/actividad/descargas" && a.rutas.some((base) => dentro(ruta, base)) ? "page" : undefined} className={`app-nav-link${a.href === "/perfil" ? " app-nav-yo" : ""}`}>
        <span className="md:hidden lg:inline-flex"><Icono nombre={a.icono} /></span>
        <span className="max-md:sr-only">{a.texto}</span>
      </Link>)}
    </nav>
    <nav aria-label="Atajos" className="app-atajos">
      {ATAJOS.map((a) => <Link key={a.href} href={a.href} prefetch={false} aria-current={a.href === ruta ? "page" : undefined} className="app-nav-link"><Icono nombre={a.icono} /><span>{a.texto}</span></Link>)}
    </nav>
    <YoEnElMenu actual={Boolean(ruta && AREAS.at(-1)!.rutas.some((base) => dentro(ruta, base)))} />
  </>;
}

/** Tu avatar al pie de la barra lateral, como en las capturas. */
function YoEnElMenu({ actual }: { actual: boolean }) {
  const { preferencias } = usePreferencias();
  const nombre = preferencias.nombre.trim();
  return <Link href="/perfil" prefetch={false} className="app-yo" aria-current={actual ? "page" : undefined}>
    <Avatar nombre={nombre || "PEAK"} color={AVATARES[preferencias.avatar] ?? AVATARES[0]} className="size-9 text-xs" />
    <span className="truncate">{nombre || "Tu perfil"}</span>
  </Link>;
}

function MenuActual() {
  const ruta = usePathname();
  // Favoritas usa la dirección de las rutas, pero en el menú no es Explorar.
  const favoritas = useSearchParams().get("favoritas") === "1";
  return <Menu ruta={ruta === "/rutas" && favoritas ? "/rutas?favoritas=1" : ruta} />;
}

export function Header() {
  return <header className="app-header sticky top-0 z-[1100]">
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
      <div className="app-marca">
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label="PEAK, ir al inicio"><Logo /></Link>
        <div className="app-acciones">
          <Link href="/comunidad#publicar" prefetch={false} className="icon-btn" aria-label="Publicar una ruta"
            onClick={() => window.setTimeout(() => document.getElementById("publicacion")?.focus(), 300)}><Icono nombre="mas" /></Link>
          <Link href="/mensajes" prefetch={false} className="icon-btn" aria-label="Mensajes"><Icono nombre="mensaje" /></Link>
        </div>
      </div>
      <Suspense fallback={<Menu />}><MenuActual /></Suspense>
    </div>
  </header>;
}
