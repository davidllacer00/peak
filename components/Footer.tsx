import { SITE } from "@/lib/peak/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="on-dark border-t-2 border-outline bg-house text-on-dark">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm md:grid-cols-3">
        <div>
          <span className="inline-block rounded-pill bg-white py-1 pl-1 pr-4 [&_span_span]:text-[#006241]"><Logo /></span>
          <p className="mt-3 text-on-dark/80">Proyecto académico de un máster. No sustituye tu propio criterio ni los avisos oficiales.</p>
        </div>
        <div>
          <p className="font-bold">Atribuciones</p>
          <ul className="mt-2 space-y-2">
            <li>Rutas: <a className="underline" href="https://www.openstreetmap.org/copyright">© colaboradores de OpenStreetMap (ODbL)</a></li>
            <li>Tiempo: <a className="underline" href="https://open-meteo.com/">Open-Meteo.com (CC BY 4.0)</a></li>
          </ul>
        </div>
        <div>
          <p className="font-bold">Código</p>
          <p className="mt-2">{SITE.repoUrl ? <a className="underline" href={SITE.repoUrl}>Repositorio en GitHub</a> : "Repositorio en GitHub: próximamente"}</p>
        </div>
      </div>
    </footer>
  );
}
