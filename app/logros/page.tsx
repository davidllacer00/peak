import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Pantalla } from "@/components/ui/Pantalla";
import { Logros } from "@/components/logros/Logros";

export const metadata: Metadata = { title: "Logros" };

export default function Page() {
  return (
    <Pagina>
      <Pantalla area="mipeak" titulo="Logros" entradilla="Cada ruta cuenta.">
        <Logros />
      </Pantalla>
    </Pagina>
  );
}
