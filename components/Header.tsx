"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const PAGINAS = [
  { href: "/", texto: "Ruta para ti" },
  { href: "/que-es", texto: "¿Qué es PEAK?" },
  { href: "/rutas", texto: "Ver todas las rutas" },
  { href: "/cuenta", texto: "Mi PEAK" },
];

export function Header() {
  const actual = usePathname();
  return (
    <header className="sticky top-0 z-[1100] bg-card shadow-(--shadow-nav)">
      <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <Link href="/" aria-label="PEAK, ir al inicio"><Logo /></Link>
        <ul className="flex flex-wrap gap-2 text-sm font-bold">
          {PAGINAS.map((p) => (
            <li key={p.href}>
              <Link href={p.href} aria-current={p.href === actual ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-pill border px-4 ${p.href === actual ? "border-accent bg-accent text-on-dark" : "border-ink/70 bg-card hover:bg-mint"}`}>
                {p.texto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
