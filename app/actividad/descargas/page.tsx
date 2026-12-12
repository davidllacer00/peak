import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Descargas } from "@/components/actividad/Descargas";

export const metadata: Metadata = { title: "Descargas" };

export default function Page() {
  return <Pagina><Descargas /></Pagina>;
}
