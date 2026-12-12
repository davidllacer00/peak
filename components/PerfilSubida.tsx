import { alturaEn, type Perfil } from "@/lib/peak/seguimiento";

export function PerfilSubida({ perfil, kmActual }: { perfil?: Perfil; kmActual?: number }) {
  if (!perfil || perfil.length < 2) return null;
  const km = perfil.at(-1)![0];
  const alturas = perfil.map(([, altura]) => altura);
  const min = Math.min(...alturas), max = Math.max(...alturas);
  const x = (dist: number) => 50 + 322 * dist / (km || 1);
  const y = (altura: number) => max === min ? 75 : 126 - 102 * (altura - min) / (max - min);
  const linea = perfil.map(([dist, altura]) => `${x(dist)},${y(altura)}`).join(" ");
  const actual = kmActual === undefined ? undefined : Math.max(0, Math.min(km, kmActual));

  return <section className="space-y-2">
    <h2 className="text-2xl">Perfil de subida</h2>
    <svg viewBox="0 0 400 160" className="w-full max-w-3xl text-ink" role="img"
      aria-label={`Perfil de ${km.toLocaleString("es-ES")} km, desde ${min} hasta ${max} metros de altitud${actual === undefined ? "" : `, vas por el km ${actual.toLocaleString("es-ES", { maximumFractionDigits: 2 })}`}`}>
      <path d="M50 24v102h322" fill="none" stroke="currentColor" />
      <polygon points={`50,126 ${linea} 372,126`} fill="var(--mint)" />
      <polyline points={linea} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      <g fill="currentColor" fontSize="13">
        <text x="46" y={max === min ? 79 : 28} textAnchor="end">{max} m</text>
        {max !== min && <text x="46" y="130" textAnchor="end">{min} m</text>}
        <text x="50" y="148">0 km</text>
        <text x="372" y="148" textAnchor="end">{km.toLocaleString("es-ES")} km</text>
      </g>
      {actual !== undefined && <>
        <line x1={x(actual)} x2={x(actual)} y1="24" y2="126" stroke="currentColor" strokeDasharray="4 3" />
        <circle cx={x(actual)} cy={y(alturaEn(perfil, actual))} r="5" fill="#cba258" stroke="#1e3932" strokeWidth="2" />
      </>}
    </svg>
  </section>;
}
