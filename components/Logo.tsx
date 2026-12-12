/** Alguien haciendo cumbre con los brazos en alto, con el sol detrás: "estás en tu PEAK". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="31" fill="#cba258" />
      <circle cx="32" cy="25" r="17" fill="#faf6ee" opacity=".55" />
      <path d="M4.5 46 32 27l27.5 19A31 31 0 0 1 4.5 46Z" fill="#006241" />
      <path d="M32 27 41 33.3l-4.5-.8-3 3.2-4-3.4-6 1Z" fill="#ffffff" />
      <g stroke="#1e3932" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M32 16.5v6M32 22.5 29 27.5M32 22.5l3 4.5M32 18.5l-6-6M32 18.5l6-6" />
      </g>
      <circle cx="32" cy="12.5" r="3" fill="#1e3932" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className="size-10" />
      <span className="font-title text-2xl font-black leading-none tracking-wide text-brand">PEAK</span>
    </span>
  );
}
