import { AreaTabs, type Area } from "./AreaTabs";

/** Cabecera común de las pantallas de cada área. */
export function Pantalla({ area, titulo, entradilla, marca, ancho = "max-w-6xl", children }: {
  area: Area; titulo: string; entradilla?: string; marca?: React.ReactNode; ancho?: string; children: React.ReactNode;
}) {
  return <div className={`mx-auto space-y-6 px-4 py-6 sm:py-10 ${ancho}`}>
    <AreaTabs area={area} />
    <header className="space-y-3">
      <h1 className="text-4xl sm:text-5xl">{titulo}</h1>
      {entradilla && <p className="max-w-2xl text-lg text-ink-soft">{entradilla}</p>}
      {marca}
    </header>
    {children}
  </div>;
}
