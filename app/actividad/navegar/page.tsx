import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { Navegar } from "@/components/actividad/Navegar";
import { CATALOGO } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Navegar" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ruta?: string }> }) {
  const { ruta } = await searchParams;
  const inicial = CATALOGO.find((r) => r.id === ruta);
  return <Pagina><Navegar key={inicial?.id} inicial={inicial} sinMedir={Boolean(ruta) && !inicial} /></Pagina>;
}
