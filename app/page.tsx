import { Advisor } from "@/components/Advisor";
import { Pagina } from "@/components/Pagina";
import { RouteCarousel } from "@/components/RouteCarousel";
import medidas from "@/data/medidas-rutas.json";
import { ParaTi } from "@/components/ParaTi";
import { CATALOGO } from "@/lib/catalogo";
import { asequible, recomendar } from "@/lib/para-ti";

export default function Home() {
  // Para abrir boca: rutas de una mañana, de sierras distintas y que no estén ya en las recomendaciones generales.
  const yaVistas = new Set(recomendar(CATALOGO, { nivel: "", zonas: [], tipos: [] }).lista.map(({ ruta }) => ruta.id));
  const candidatas = medidas.filter((m) => asequible(m) && m.km >= 6 && !yaVistas.has(m.id)).sort((a, b) => Number(b.circular) - Number(a.circular));
  const catalogo = candidatas.filter((m, i) => candidatas.findIndex((o) => o.zona === m.zona) === i).slice(0, 6).map((m) => ({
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
