import { HOY_DEMO, totales, type Actividad } from "./datos";

const DIA = 86_400_000;
const SEMANA = 7 * DIA;
const XP_POR_NIVEL = 500;

function lunes(fecha: string) {
  const dia = new Date(`${fecha}T00:00:00Z`);
  return dia.getTime() - ((dia.getUTCDay() + 6) % 7) * DIA;
}

export function calcularLogros(actividades: Actividad[], hoy = HOY_DEMO) {
  const historial = actividades.filter((actividad) => actividad.fecha <= hoy);
  const total = totales(historial);
  const zonas = new Set(historial.map(({ ruta }) => ruta.zona));
  const semanaActual = lunes(hoy);
  const semanas = new Set(historial.map(({ fecha }) => lunes(fecha)));
  const rutasSemana = historial.filter(({ fecha }) => lunes(fecha) === semanaActual).length;
  let racha = 0;
  let semana = semanas.has(semanaActual) ? semanaActual : semanaActual - SEMANA;
  while (semanas.has(semana)) {
    racha++;
    semana -= SEMANA;
  }

  const masLarga = historial.reduce<Actividad | undefined>((mejor, actual) =>
    !mejor || actual.km > mejor.km ? actual : mejor, undefined);
  const mayorSubida = historial.reduce<Actividad | undefined>((mejor, actual) =>
    !mejor || actual.desnivelM > mejor.desnivelM ? actual : mejor, undefined);

  const insignias = [
    { id: "paso", titulo: "Primer paso", detalle: "Completa tu primera ruta.", conseguida: total.rutas >= 1 },
    { id: "distancia", titulo: "Diez kilómetros", detalle: "Completa una ruta de 10 km o más.", conseguida: (masLarga?.km ?? 0) >= 10 },
    { id: "subida", titulo: "Mil metros de subida", detalle: "Acumula 1.000 m de desnivel positivo.", conseguida: total.desnivelM >= 1000 },
    { id: "rutas", titulo: "Cinco caminos", detalle: "Completa cinco rutas.", conseguida: total.rutas >= 5 },
    { id: "sierras", titulo: "Nueva sierra", detalle: "Camina por dos zonas distintas.", conseguida: zonas.size >= 2 },
    { id: "racha", titulo: "Tres semanas en marcha", detalle: "Encadena tres semanas con alguna ruta.", conseguida: racha >= 3 },
    { id: "cumbre", titulo: "Una gran subida", detalle: "Supera o iguala 1.000 m de desnivel en una ruta.", conseguida: (mayorSubida?.desnivelM ?? 0) >= 1000 },
    { id: "horizonte", titulo: "Nuevos horizontes", detalle: "Completa veinte rutas.", conseguida: total.rutas >= 20 },
  ] as const;

  const xp = total.rutas * 50 + Math.floor(total.km) * 2 + Math.floor(total.desnivelM / 100) * 5;
  return {
    total, zonas: zonas.size, rutasSemana, racha, masLarga, mayorSubida, insignias, xp,
    nivel: 1 + Math.floor(xp / XP_POR_NIVEL),
    xpNivel: xp % XP_POR_NIVEL,
    xpPorNivel: XP_POR_NIVEL,
  };
}
