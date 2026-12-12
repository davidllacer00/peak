import { chainSegments, haversine, unirRecorrido, type LatLon } from "../geo";

export type Perfil = readonly (readonly [km: number, altura: number])[];
export type Lectura = LatLon & { accuracy: number; timestamp: number };
type Tramo = { a: LatLon; b: LatLon; inicio: number; metros: number };
export type Recorrido = { tramos: Tramo[]; metros: number; km: number };
export type Progreso = { km: number; faltaKm: number; separacionM: number };
export type Seguimiento = {
  posicion?: Lectura;
  metros: number;
  velocidad?: number;
  progreso?: Progreso;
  subidaM: number;
};

export const inicioSeguimiento: Seguimiento = { metros: 0, subidaM: 0 };

export function prepararRecorrido(track: [number, number][][], km: number, idaYVuelta: boolean, medido: boolean): Recorrido {
  const partes = track.map((tramo) => tramo.map(([lat, lon]) => ({ lat, lon })));
  const linea = medido ? unirRecorrido(partes) : null;
  const { points, gapsM } = linea ? { points: linea, gapsM: [] } : chainSegments(partes);
  let orden = gapsM.length ? partes : [points];
  if (idaYVuelta) orden = [...orden, ...orden.slice().reverse().map((tramo) => tramo.slice().reverse())];
  let metros = 0;
  const tramos = orden.flatMap((parte) => parte.slice(1).flatMap((b, i) => {
    const a = parte[i]!;
    const longitud = haversine(a, b);
    if (!longitud) return [];
    const tramo = { a, b, inicio: metros, metros: longitud };
    metros += longitud;
    return [tramo];
  }));
  return { tramos, metros, km: km > 0 ? km : metros / 1000 };
}

/** Proyecta sobre cada segmento. En cruces, prioriza el avance compatible con la última lectura. */
export function proyectar(recorrido: Recorrido, punto: LatLon, esperadoKm = 0): Progreso | undefined {
  const escalaLon = Math.cos(punto.lat * Math.PI / 180);
  let cercano: Progreso | undefined;
  let opciones: Progreso[] = [];
  for (const { a, b, inicio, metros } of recorrido.tramos) {
    const x = (b.lon - a.lon) * escalaLon;
    const y = b.lat - a.lat;
    const longitud = x * x + y * y;
    const t = longitud ? Math.min(1, Math.max(0, ((punto.lon - a.lon) * escalaLon * x + (punto.lat - a.lat) * y) / longitud)) : 0;
    const separacionM = haversine(punto, { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t });
    const km = (inicio + metros * t) * recorrido.km / recorrido.metros;
    const opcion = { km, faltaKm: Math.max(0, recorrido.km - km), separacionM };
    if (!cercano || separacionM < cercano.separacionM) {
      cercano = opcion;
      opciones = opciones.filter((p) => p.separacionM <= separacionM + 5);
    }
    if (separacionM <= cercano.separacionM + 5) opciones.push(opcion);
  }
  if (!cercano) return undefined;
  // En una ida y vuelta el mismo punto existe dos veces en la línea.
  const elegido = opciones.reduce((mejor, p) => Math.abs(p.km - esperadoKm) < Math.abs(mejor.km - esperadoKm) ? p : mejor, cercano);
  return { ...elegido, separacionM: cercano.separacionM };
}

export function alturaEn(perfil: Perfil, km: number): number {
  const indice = perfil.findIndex(([dist]) => dist >= km);
  if (indice < 0) return perfil.at(-1)?.[1] ?? 0;
  const [dist, altura] = perfil[indice]!;
  const previo = perfil[indice - 1];
  if (!previo || dist === previo[0]) return altura;
  return previo[1] + (altura - previo[1]) * (km - previo[0]) / (dist - previo[0]);
}

function subidaEntre(perfil: Perfil, desde: number, hasta: number) {
  const medio = perfil.filter(([km]) => km > Math.min(desde, hasta) && km < Math.max(desde, hasta));
  if (hasta < desde) medio.reverse();
  const alturas = [alturaEn(perfil, desde), ...medio.map(([, altura]) => altura), alturaEn(perfil, hasta)];
  return alturas.reduce((suma, altura, i) => i ? suma + Math.max(0, altura - alturas[i - 1]!) : suma, 0);
}

export function incorporarLectura(estado: Seguimiento, lectura: Lectura, recorrido: Recorrido, perfil?: Perfil, nuevaTanda = false): Seguimiento {
  if (!Number.isFinite(lectura.accuracy) || lectura.accuracy > 50) return estado;
  const anterior = nuevaTanda ? undefined : estado.posicion;
  const salto = anterior ? haversine(anterior, lectura) : 0;
  if (anterior && (salto < 5 || lectura.timestamp <= anterior.timestamp)) return estado;

  const esperado = (estado.progreso?.km ?? 0) + salto / 1000;
  const proyeccion = proyectar(recorrido, lectura, esperado);
  const progreso = proyeccion && proyeccion.separacionM > 100 && estado.progreso
    ? { ...estado.progreso, separacionM: proyeccion.separacionM }
    : proyeccion;
  const subida = perfil && anterior && estado.progreso && progreso &&
    estado.progreso.separacionM <= 100 && progreso.separacionM <= 100
    ? subidaEntre(perfil, estado.progreso.km, progreso.km) : 0;
  return {
    posicion: lectura,
    metros: estado.metros + salto,
    velocidad: anterior ? salto * 3600 / (lectura.timestamp - anterior.timestamp) : undefined,
    progreso,
    subidaM: estado.subidaM + subida,
  };
}

export function ritmo(metros: number, segundos: number): number | undefined {
  return metros > 0 && segundos > 0 ? segundos / 60 / (metros / 1000) : undefined;
}
