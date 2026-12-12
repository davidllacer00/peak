import { Advisor } from "@/components/Advisor";
import { Pagina } from "@/components/Pagina";
import { ParaTi } from "@/components/ParaTi";
import { CATALOGO } from "@/lib/catalogo";

export default function Home() {
  return (
    <Pagina>
      <Advisor />
      <ParaTi catalogo={CATALOGO} />
    </Pagina>
  );
}
