import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Senderistas } from "@/components/comunidad/Senderistas";

export const metadata: Metadata = { title: "Senderistas" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="comunidad" titulo="Senderistas" entradilla="Encuentra gente con la que compartes afición." marca={<DemoMarca>Perfiles de ejemplo</DemoMarca>}>
        <SoloConDemos><Senderistas /></SoloConDemos>
      </Pantalla>
    </Pagina>
  );
}
