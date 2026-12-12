/** Anillo de progreso de 0 a 1. */
export function Anillo({ valor, etiqueta, children, className = "size-44" }: { valor: number; etiqueta: string; children?: React.ReactNode; className?: string }) {
  const parte = Math.min(1, Math.max(0, valor));
  return <div role="img" aria-label={`${etiqueta}: ${Math.round(parte * 100)} %`} className={`relative grid place-items-center ${className}`}>
    <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--mint)" strokeWidth="10" />
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={`${parte * 100} 100`} />
    </svg>
    <div className="text-center">{children}</div>
  </div>;
}
