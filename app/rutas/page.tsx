import { Suspense } from "react";
import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { RoutesSection } from "@/components/RoutesSection";
import { AreaTabs } from "@/components/ui/AreaTabs";
import { CATALOGO, INICIOS } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Todas las rutas" };

export default function Rutas() {
  return (
    <Pagina>
      <div className="mx-auto max-w-6xl px-4 pt-4"><AreaTabs area="explorar" /></div>
      <Suspense fallback={<p className="p-4">Buscando rutas…</p>}><RoutesSection inicios={INICIOS} catalogo={CATALOGO} /></Suspense>
    </Pagina>
  );
}
