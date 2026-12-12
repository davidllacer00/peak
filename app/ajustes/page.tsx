import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Ajustes } from "@/components/perfil/Ajustes";

export const metadata: Metadata = { title: "Ajustes", robots: { index: false } };

export default function Page() {
  return <Pagina><Ajustes /></Pagina>;
}
