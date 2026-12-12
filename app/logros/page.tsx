import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Logros } from "@/components/logros/Logros";

export const metadata: Metadata = { title: "Logros" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="mipeak" titulo="Logros" entradilla="Cada ruta cuenta." marca={<DemoMarca>Progreso con actividades de ejemplo</DemoMarca>}>
        <SoloConDemos><Logros /></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
