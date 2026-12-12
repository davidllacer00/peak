import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { NuevaClave } from "@/components/perfil/NuevaClave";

export const metadata: Metadata = { title: "Contraseña nueva", robots: { index: false } };

export default function Page() {
  return <Pagina><NuevaClave /></Pagina>;
}
