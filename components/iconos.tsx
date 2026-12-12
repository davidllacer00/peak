const trazos = {
  inicio: "M3 11 12 3l9 8v10H3z M9 21v-7h6v7",
  rutas: "M2 19 9 6l4 7 3-5 6 11z",
  corazon: "M12 21 4 13C-2 7 6 0 12 7c6-7 14 0 8 6z",
  info: "M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  cuenta: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 22v-2a8 8 0 0 1 16 0v2",
  flecha: "M3 12h17m-7-7 7 7-7 7",
  volver: "M21 12H4m7-7-7 7 7 7",
  compartir: "M12 15V2m-5 5 5-5 5 5 M4 12v9h16v-9",
  destello: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
  micro: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4m-4 0h8",
  distancia: "M3 7h18v10H3z M7 7v4m5-4v4m5-4v4",
  subida: "m3 20 7-7 4 4 7-12m-7 0h7v7",
  tiempo: "M12 6v6l4 3 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
};

export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre, lleno = false }: { nombre: NombreIcono; lleno?: boolean }) {
  return <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill={lleno ? "currentColor" : "none"} stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trazos[nombre]} /></svg>;
}
