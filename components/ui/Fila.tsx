import Link from "next/link";
import { Icono } from "../iconos";

/** Fila de lista como en las capturas: imagen o icono, dos líneas y algo a la derecha. */
export function Fila({ href, onClick, media, titulo, detalle, fin, className = "" }: {
  href?: string; onClick?: () => void; media?: React.ReactNode; titulo: React.ReactNode; detalle?: React.ReactNode; fin?: React.ReactNode; className?: string;
}) {
  const interior = <>
    {media}
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate font-bold">{titulo}</span>
      {detalle && <span className="block truncate text-sm text-ink-soft">{detalle}</span>}
    </span>
    {fin ?? ((href || onClick) && <span aria-hidden="true" className="text-ink-soft"><Icono nombre="flecha" /></span>)}
  </>;
  const estilo = `fila ${className}`;
  if (href) return <Link href={href} prefetch={false} className={estilo}>{interior}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${estilo} w-full cursor-pointer`}>{interior}</button>;
  return <div className={estilo}>{interior}</div>;
}
