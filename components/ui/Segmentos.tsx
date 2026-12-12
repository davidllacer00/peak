/** Selector en cápsula (Semana · Mes · Año). */
export function Segmentos<T extends string>({ titulo, opciones, valor, elegir }: {
  titulo: string; opciones: readonly (readonly [T, string])[]; valor: T; elegir: (v: T) => void;
}) {
  return <div role="group" aria-label={titulo} className="segmentos">
    {opciones.map(([v, texto]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => elegir(v)}>{texto}</button>)}
  </div>;
}
