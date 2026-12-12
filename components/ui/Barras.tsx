/** Gráfico de barras sencillo, con los valores también como texto para lectores de pantalla. */
export function Barras({ datos, unidad, titulo }: { datos: { etiqueta: string; valor: number }[]; unidad: string; titulo: string }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return <figure>
    <figcaption className="sr-only">{titulo}</figcaption>
    <ul className="flex h-44 items-end gap-1.5">
      {datos.map((d) => <li key={d.etiqueta} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
        <span className="sr-only">{d.etiqueta}: {d.valor.toLocaleString("es-ES", { maximumFractionDigits: 1 })} {unidad}</span>
        <span aria-hidden="true" className="w-full max-w-10 rounded-full bg-gradient-to-t from-accent to-[#7ec9a5]" style={{ height: `${Math.max(d.valor ? 6 : 2, (d.valor / max) * 100)}%`, opacity: d.valor ? 1 : .25 }} />
        <span aria-hidden="true" className="w-full truncate text-center text-xs text-ink-soft">{d.etiqueta}</span>
      </li>)}
    </ul>
  </figure>;
}
