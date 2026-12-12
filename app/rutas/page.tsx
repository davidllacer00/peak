import { Suspense } from "react";
import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { RoutesSection } from "@/components/RoutesSection";

export const metadata: Metadata = { title: "Todas las rutas" };

export default function Rutas() {
  return (
    <Pagina>
      <Suspense fallback={<p className="p-4">Buscando rutas…</p>}><RoutesSection /></Suspense>
    </Pagina>
  );
}
