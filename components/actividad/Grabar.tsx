"use client";

import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import { Simulador } from "./Simulador";

export function Grabar() {
  return <Pantalla area="actividad" titulo="Grabar" marca={<DemoMarca>Grabación simulada</DemoMarca>}>
    <SoloConDemos><Simulador modo="grabar" /></SoloConDemos>
  </Pantalla>;
}
