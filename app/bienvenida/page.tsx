import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Bienvenida } from "@/components/perfil/Bienvenida";

export const metadata: Metadata = { title: "Bienvenida" };

export default function Page() {
  return <Pagina><Bienvenida /></Pagina>;
}
