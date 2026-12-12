import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Novedades } from "@/components/comunidad/Novedades";

export const metadata: Metadata = { title: "Comunidad" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="comunidad" titulo="Comunidad" entradilla="Comparte lo que te has encontrado por el camino." marca={<DemoMarca>Publicaciones de ejemplo</DemoMarca>}>
        <SoloConDemos><Novedades /></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
