"use client";

import Link from "next/link";
import { CLAVE_DEMOS_ACTIVAS } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";

/** Marca discreta y clara de "esto es una demo". */
export function DemoMarca({ children = "Demostración con datos de ejemplo" }: { children?: React.ReactNode }) {
  return <p className="inline-flex flex-wrap items-center gap-2 rounded-pill border border-gold/50 bg-gold-wash px-3 py-1 text-sm text-ink">
    <strong className="rounded-pill bg-ink px-2 py-0.5 text-xs font-bold tracking-wide text-white">DEMO</strong>
    <span>{children}</span>
    <Link href="/demo" className="inline-flex min-h-11 items-center underline sm:min-h-0">Qué es esto</Link>
  </p>;
}

/** Envuelve las pantallas demo: respeta el interruptor general de /demo. */
export function SoloConDemos({ children }: { children: React.ReactNode }) {
  const [activas] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  if (activas) return <>{children}</>;
  return <div className="ticket mx-auto max-w-md p-6 text-center">
    <h2 className="text-2xl">Las demostraciones están apagadas</h2>
    <p className="mt-2 text-ink-soft">Esta pantalla todavía no funciona con datos reales.</p>
    <Link href="/demo" className="btn btn-primary mt-4">Volver a activarlas</Link>
  </div>;
}
