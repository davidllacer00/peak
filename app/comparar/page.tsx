import { Suspense } from "react";
import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Comparador } from "@/components/explorar/Comparador";
import { Pantalla } from "@/components/ui/Pantalla";
import { CATALOGO } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Comparar rutas" };

export default function Page() {
  return <Pagina>
    <Pantalla area="explorar" titulo="Compara rutas">
      <Suspense fallback={<p role="status">Un momento…</p>}><Comparador catalogo={CATALOGO} /></Suspense>
    </Pantalla>
  </Pagina>;
}
