"use client";

import { Icono } from "@/components/iconos";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { Pantalla } from "@/components/ui/Pantalla";
import type { RutaDemo } from "@/lib/demo/datos";
import { Simulador } from "./Simulador";

export function Navegar({ inicial, sinMedir }: { inicial?: RutaDemo; sinMedir?: boolean }) {
  return <Pantalla area="actividad" titulo="Navegar" marca={<DemoMarca>Trazado real, posición simulada</DemoMarca>}>
    <p className="sticky top-16 z-[1050] flex items-center gap-2 rounded-field border border-gold bg-gold-wash p-3 font-bold lg:top-2">
      <Icono nombre="info" /> Simulación: no sirve para orientarte en el monte.
    </p>
    {sinMedir && <p role="status">Esa ruta aún no está medida, así que te enseño la demostración con otra.</p>}
    <SoloConDemos><Simulador modo="navegar" inicial={inicial} /></SoloConDemos>
  </Pantalla>;
}
