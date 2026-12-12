/** Avatar con iniciales: no usa fotos de personas. */
export function Avatar({ nombre, color = "#006241", className = "size-11 text-sm" }: { nombre: string; color?: string; className?: string }) {
  const iniciales = nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "PK";
  return <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-white ${className}`} style={{ background: color }}>{iniciales}</span>;
}
