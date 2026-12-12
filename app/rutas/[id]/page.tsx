import { FichaRuta } from "@/components/FichaRuta";
import { Pagina } from "@/components/Pagina";

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Pagina><FichaRuta key={id} id={id} /></Pagina>;
}
