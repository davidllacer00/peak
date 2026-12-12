import type { Metadata } from "next";
import { FichaRuta } from "@/components/FichaRuta";
import { Pagina } from "@/components/Pagina";
import { CATALOGO } from "@/lib/catalogo";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const ruta = CATALOGO.find((r) => r.id === id);
  return ruta ? { title: ruta.nombre } : {};
}

export default async function Ficha({ params }: Props) {
  const { id } = await params;
  return <Pagina><FichaRuta key={id} id={id} /></Pagina>;
}
