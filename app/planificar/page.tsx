import { Suspense } from "react";
import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Planificador } from "@/components/explorar/Planificador";
import { Pantalla } from "@/components/ui/Pantalla";
import { CATALOGO } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Planificar salida" };

export default function Page() {
  return <Pagina>
    <Pantalla area="explorar" titulo="Planifica tu salida" entradilla="Parte de una ruta real, ponle día y mira el tiempo y qué llevar.">
      <Suspense fallback={<p role="status">Un momento…</p>}><Planificador catalogo={CATALOGO} /></Suspense>
    </Pantalla>
  </Pagina>;
}
