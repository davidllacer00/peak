const trazos = {
  inicio: "M3 11 12 3l9 8v10H3z M9 21v-7h6v7",
  rutas: "M2 19 9 6l4 7 3-5 6 11z",
  corazon: "M12 21 4 13C-2 7 6 0 12 7c6-7 14 0 8 6z",
  info: "M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  cuenta: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 22v-2a8 8 0 0 1 16 0v2",
  flecha: "M3 12h17m-7-7 7 7-7 7",
  estrella: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  volver: "M21 12H4m7-7-7 7 7 7",
  compartir: "M12 15V2m-5 5 5-5 5 5 M4 12v9h16v-9",
  destello: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
  micro: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1 M12 18v4m-4 0h8",
  distancia: "M3 7h18v10H3z M7 7v4m5-4v4m5-4v4",
  subida: "m3 20 7-7 4 4 7-12m-7 0h7v7",
  tiempo: "M12 6v6l4 3 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  campana: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4",
  escudo: "M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z",
  ojo: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  regla: "M3 15 15 3l6 6L9 21z M7 11l2 2 M11 7l2 2",
  mapa: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
  brujula: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 m-6-4-2.5 5.5L8 16l2.5-5.5z",
  actividad: "M3 12h4l3-8 4 16 3-8h4",
  comunidad: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-1a7 7 0 0 1 14 0v1 M16 3.5a4 4 0 0 1 0 7.5 M22 21v-1a7 7 0 0 0-4-6.3",
  mensaje: "M4 4h16v12H9l-5 4z",
  descarga: "M12 3v12m-5-5 5 5 5-5 M4 21h16",
  trofeo: "M8 4h8v6a4 4 0 0 1-8 0z M8 6H4a4 4 0 0 0 4 5 M16 6h4a4 4 0 0 1-4 5 M12 14v4m-4 3h8",
  ajustes: "M4 6h10m4 0h2 M4 12h2m4 0h10 M4 18h10m4 0h2 M16 4v4 M8 10v4 M16 16v4",
  play: "M7 4v16l13-8z",
  pausa: "M8 5v14 M16 5v14",
  parar: "M6 6h12v12H6z",
  mas: "M12 5v14 M5 12h14",
  check: "m4 12 5 5L20 6",
  buscar: "M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M20 20l-4.5-4.5",
  punto: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11 M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
};

export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre, lleno = false }: { nombre: NombreIcono; lleno?: boolean }) {
  return <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill={lleno ? "currentColor" : "none"} stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trazos[nombre]} /></svg>;
}
