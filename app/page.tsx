import { Advisor } from "@/components/Advisor";
import { Pagina } from "@/components/Pagina";
import { RouteCarousel } from "@/components/RouteCarousel";
import medidas from "@/data/medidas-rutas.json";
import { ParaTi } from "@/components/ParaTi";
import { CATALOGO } from "@/lib/catalogo";

export default function Home() {
  const catalogo = medidas.slice(0, 6).map((m) => ({
    id: m.id, name: m.nombre, province: m.zona, km: m.km, elevationGain: m.desnivelM, difficulty: null,
  }));
  return (
    <Pagina>
      <Advisor />
      <ParaTi catalogo={CATALOGO} />
      <RouteCarousel catalogo={catalogo} />
    </Pagina>
  );
}
