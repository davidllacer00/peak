import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Grabar } from "@/components/actividad/Grabar";

export const metadata: Metadata = { title: "Actividad" };

export default function Page() {
  return <Pagina><Grabar /></Pagina>;
}
