"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "./Logo";
import { Icono, type NombreIcono } from "./iconos";

const PAGINAS: { href: string; texto: string; corto: string; icono: NombreIcono }[] = [
  { href: "/", texto: "Ruta para ti", corto: "Para ti", icono: "inicio" },
  { href: "/rutas", texto: "Ver todas las rutas", corto: "Rutas", icono: "rutas" },
  { href: "/rutas?favoritas=1", texto: "Favoritas", corto: "Favoritas", icono: "corazon" },
  { href: "/que-es", texto: "¿Qué es PEAK?", corto: "Qué es", icono: "info" },
  { href: "/cuenta", texto: "Mi PEAK", corto: "Mi PEAK", icono: "cuenta" },
];

function Menu({ actual }: { actual?: string }) {
  return <nav aria-label="Principal" className="app-nav">
    {PAGINAS.map((p) => <Link key={p.href} href={p.href} aria-label={p.texto}
      aria-current={p.href === actual ? "page" : undefined} className="app-nav-link">
      <span className="md:hidden"><Icono nombre={p.icono} /></span>
      <span className="md:hidden">{p.corto}</span><span className="hidden md:inline">{p.texto}</span>
    </Link>)}
  </nav>;
}

function MenuActual() {
  const ruta = usePathname();
  const favoritas = useSearchParams().get("favoritas") === "1";
  return <Menu actual={ruta === "/rutas" && favoritas ? "/rutas?favoritas=1" : ruta} />;
}

export function Header() {
  return <header className="sticky top-0 z-[1100] border-b-2 border-outline bg-paper">
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
      <Link href="/" className="inline-flex min-h-11 items-center" aria-label="PEAK, ir al inicio"><Logo /></Link>
      <Suspense fallback={<Menu />}><MenuActual /></Suspense>
    </div>
  </header>;
}
