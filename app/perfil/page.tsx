import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Perfil } from "@/components/perfil/Perfil";

export const metadata: Metadata = { title: "Tu perfil", robots: { index: false } };

export default function Page() {
  return <Pagina><Perfil /></Pagina>;
}
