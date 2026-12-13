import { bearing, type LatLon } from "../geo";
import { alturaEn, type Perfil, type Recorrido } from "../peak/seguimiento";
import { HOY_DEMO, type Actividad } from "./datos";

export const PERIODOS = ["Semana", "Mes", "Año", "Todo"] as const;
export type Periodo = typeof PERIODOS[number];
export const GRABACIONES_INICIALES: Actividad[] = [];

const DIA = 86_400_000;
const fechaISO = (dia: number) => new Date(dia).toISOString().slice(0, 10);
const mes = new Intl.DateTimeFormat("es-ES", { month: "short", timeZone: "UTC" });
const desde = (periodo: Periodo, hoy: number) => {
  const fecha = new Date(hoy);
  if (periodo === "Semana") return hoy - ((fecha.getUTCDay() + 6) % 7) * DIA;
  if (periodo === "Mes") return Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1);
  if (periodo === "Año") return Date.UTC(fecha.getUTCFullYear(), 0, 1);
  return -Infinity;
};

export function filtrarActividades(lista: Actividad[], periodo: Periodo, referencia = HOY_DEMO) {
  const hoy = Date.parse(referencia);
  return lista.filter(({ fecha }) => {
    const dia = Date.parse(fecha);
    return dia >= desde(periodo, hoy) && dia <= hoy;
  }).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function agruparDistancia(lista: Actividad[], periodo: Periodo, referencia = HOY_DEMO) {
  const hoy = Date.parse(referencia);
  const grupos = new Map<string, { etiqueta: string; valor: number }>();
  const inicio = periodo === "Todo"
    ? Math.min(hoy, ...lista.map(({ fecha }) => Date.parse(fecha)))
    : desde(periodo, hoy);

  function grupo(dia: number): [string, string] {
    const fecha = new Date(dia);
    if (periodo === "Semana") return [fechaISO(dia), String(fecha.getUTCDate())];
    if (periodo === "Mes") {
      const primero = fecha.getUTCDate() - ((fecha.getUTCDay() + 6) % 7);
      const etiqueta = String(Math.max(1, primero));
      return [etiqueta, etiqueta];
    }
    if (periodo === "Año") return [fechaISO(dia).slice(0, 7), mes.format(fecha).replace(".", "")];
    const anio = String(fecha.getUTCFullYear());
    return [anio, anio];
  }

  for (let dia = inicio; dia <= hoy; dia += DIA) {
    const [clave, etiqueta] = grupo(dia);
    if (!grupos.has(clave)) grupos.set(clave, { etiqueta, valor: 0 });
  }
  for (const { fecha, km } of lista) {
    const dato = grupos.get(grupo(Date.parse(fecha))[0]);
    if (dato) dato.valor += km;
  }
  return [...grupos.values()];
}

export function puntoEn(recorrido: Recorrido, metros: number): LatLon | undefined {
  const avance = Math.max(0, Math.min(metros, recorrido.metros));
  let inferior = 0;
  let superior = recorrido.tramos.length - 1;
  while (inferior < superior) {
    const medio = Math.floor((inferior + superior) / 2);
    const tramo = recorrido.tramos[medio]!;
    if (tramo.inicio + tramo.metros <= avance) inferior = medio + 1;
    else superior = medio;
  }
  const tramo = recorrido.tramos[inferior];
  if (!tramo) return;
  const { a, b, inicio, metros: longitud } = tramo;
  const parte = (avance - inicio) / longitud;
  return { lat: a.lat + (b.lat - a.lat) * parte, lon: a.lon + (b.lon - a.lon) * parte };
}

export function subidaHasta(perfil: Perfil, km: number) {
  const inicio = perfil[0];
  if (!inicio || km <= inicio[0]) return 0;
  let anterior = inicio[1];
  let total = 0;
  for (const [distancia, altura] of perfil) {
    if (distancia >= km) break;
    total += Math.max(0, altura - anterior);
    anterior = altura;
  }
  return total + Math.max(0, alturaEn(perfil, km) - anterior);
}

export function proximoGiro(recorrido: Recorrido, metros: number) {
  const ventana = 25;
  for (let centro = metros + ventana; centro <= Math.min(metros + 250, recorrido.metros - ventana); centro += ventana) {
    const antes = puntoEn(recorrido, centro - ventana)!;
    const punto = puntoEn(recorrido, centro)!;
    const despues = puntoEn(recorrido, centro + ventana)!;
    const giro = (bearing(punto, despues) - bearing(antes, punto) + 540) % 360 - 180;
    if (Math.abs(giro) >= 40) return { lado: giro > 0 ? "derecha" : "izquierda", metros: centro - metros };
  }
}
