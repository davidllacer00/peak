import { Suspense } from "react";
import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Mensajes } from "@/components/comunidad/Mensajes";

export const metadata: Metadata = { title: "Mensajes" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="comunidad" titulo="Mensajes" entradilla="Tus mensajes se guardan en este navegador." marca={<DemoMarca>Conversaciones de ejemplo</DemoMarca>}>
        <SoloConDemos><Suspense fallback={<p role="status">Cargando conversaciones…</p>}><Mensajes /></Suspense></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
