import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Resumen } from "@/components/actividad/Resumen";

export const metadata: Metadata = { title: "Resumen de actividad" };

export default function Page() {
  return <Pagina><Resumen /></Pagina>;
}
