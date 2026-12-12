import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Publicar } from "@/components/comunidad/Novedades";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";

export const metadata: Metadata = { title: "Publicar" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="publicar" titulo="Publicar" ancho="max-w-2xl" marca={<DemoMarca>No se envía a nadie</DemoMarca>}>
        <SoloConDemos><Publicar /></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
