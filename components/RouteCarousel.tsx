import Link from "next/link";
import type { RouteSummary } from "@/lib/peak/types";
import { RouteCard } from "./RouteCard";

export function RouteCarousel({ catalogo }: { catalogo: RouteSummary[] }) {
  return <section aria-labelledby="abrir-boca" className="bg-paper">
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="abrir-boca" className="text-3xl">Para ir abriendo boca</h2>
        <Link href="/rutas" className="chip">Ver todas</Link>
      </div>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto p-2 pb-4">
        {catalogo.map((ruta) => <li key={ruta.id} className="w-[min(17rem,85%)] shrink-0 snap-start"><RouteCard ruta={ruta} /></li>)}
      </ul>
    </div>
  </section>;
}
