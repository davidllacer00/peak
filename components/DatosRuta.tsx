import { Icono, type NombreIcono } from "./iconos";

export function DatosRuta({ datos }: { datos: { titulo: string; valor?: string; icono: NombreIcono }[] }) {
  return <dl className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]">
    {datos.map(({ titulo, valor, icono }) => valor !== undefined && <div key={titulo} className="rounded-field border border-line bg-card/60 p-3">
      <dt className="flex flex-wrap items-center gap-1.5 text-sm text-ink-soft"><Icono nombre={icono} />{titulo}</dt>
      <dd className="mt-1 text-xl font-extrabold tracking-tight tabular-nums">{valor}</dd>
    </div>)}
  </dl>;
}
