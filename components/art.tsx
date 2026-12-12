/** Ilustraciones propias en SVG. */
export function Topo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5">
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} transform={`translate(200 200) scale(${0.22 + i * 0.11}) rotate(${i * 7})`} vectorEffect="non-scaling-stroke"
          d="M0-150C70-160 130-110 155-40S150 90 80 130-60 170-110 110-175-10-130-80-60-142 0-150Z" />
      ))}
    </svg>
  );
}

export function PosterScene() {
  return (
    <svg viewBox="0 0 400 460" className="h-auto w-full" role="img" aria-label="Póster retro: una persona en la cumbre de una montaña nevada, con las letras PEAK detrás">
      <rect width="400" height="460" fill="#1e3932" />
      <circle cx="300" cy="250" r="70" fill="#cba258" />
      <text x="200" y="228" textAnchor="middle" fill="#d4e9e2" fontSize="215" textLength="360" lengthAdjust="spacingAndGlyphs" style={{ fontFamily: "var(--font-jakarta), system-ui, sans-serif", fontWeight: 800 }}>PEAK</text>
      <path d="M-10 460 90 300l40 34 85-168 80 130 33-24 82 122v66Z" fill="#006241" />
      <path d="M215 166 262 243l-24-8-16 22-20-24-28 12Z" fill="#ffffff" />
      <path d="M-10 460 120 372l90 40 90-62 110 58v52Z" fill="#2b5148" />
      <g stroke="#1e3932" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M215 141v15M215 156l-8 12M215 156l8 12M215 146l-14-13M215 146l14-13" />
      </g>
      <circle cx="215" cy="132" r="7" fill="#ffffff" stroke="#1e3932" strokeWidth="3" />
    </svg>
  );
}
