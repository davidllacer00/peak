import { Pagina } from "@/components/Pagina";
import { SeguirRuta } from "@/components/SeguirRuta";

export default async function Seguir({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Pagina><SeguirRuta key={id} id={id} /></Pagina>;
}
