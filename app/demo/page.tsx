import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { ModoDemo } from "@/components/perfil/ModoDemo";

export const metadata: Metadata = { title: "Modo demostración", robots: { index: false } };

export default function Page() {
  return <Pagina><ModoDemo /></Pagina>;
}
