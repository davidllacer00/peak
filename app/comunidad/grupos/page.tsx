import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Grupos } from "@/components/comunidad/Grupos";

export const metadata: Metadata = { title: "Grupos" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="comunidad" titulo="Grupos" entradilla="Descubre con quién podrías salir a caminar." marca={<DemoMarca>Grupos y quedadas de ejemplo</DemoMarca>}>
        <SoloConDemos><Grupos /></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
