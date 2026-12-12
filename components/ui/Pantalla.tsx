import { AreaTabs, type Area } from "./AreaTabs";

/** Cabecera común de las pantallas de cada área. */
export function Pantalla({ area, titulo, entradilla, marca, ancho = "max-w-6xl", children }: {
  area: Area; titulo: string; entradilla?: string; marca?: React.ReactNode; ancho?: string; children: React.ReactNode;
}) {
  return <div className={`mx-auto space-y-4 px-4 py-4 sm:py-8 ${ancho}`}>
    <AreaTabs area={area} />
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="min-w-0">
        <h1 className="text-3xl">{titulo}</h1>
        {entradilla && <p className="max-w-2xl text-ink-soft">{entradilla}</p>}
      </div>
      {marca}
    </header>
    {children}
  </div>;
}
