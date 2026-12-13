import type { GpxImportado } from "../gpx-importar";
import type { RutaCatalogo } from "../para-ti";
import type { Publicacion } from "./social";

export type Origen = "actividades" | "gpx" | "catalogo" | "manual";
export type Paso = "origen" | Origen | "datos" | "experiencia" | "media" | "vista" | "creada";

export const TIPOS = ["Circular", "Ida y vuelta", "Lineal"] as const;
export const DIFICULTADES = ["Fácil", "Media", "Difícil"] as const;
export const VALORACIONES = ["Muy mala", "Mala", "Aceptable", "Buena", "Excelente"] as const;
export const VISIBILIDADES = ["Toda la comunidad", "Solo seguidores", "Privada"] as const;

export interface DatosRecorrido {
  nombre: string;
  tipo?: typeof TIPOS[number];
  fecha?: string;
  zona?: string;
  km: number;
  minutos?: number;
  subidaM?: number;
  altitudM?: number;
  catalogoId?: string;
}

export interface CamposRuta {
  nombre: string;
  tipo: "" | typeof TIPOS[number];
  fecha: string;
  zona: string;
  km: string;
  horas: string;
  minutos: string;
  subidaM: string;
  altitudM: string;
  catalogoId?: string;
}

export interface Experiencia {
  titulo: string;
  valoracion: number;
  dificultad: "" | typeof DIFICULTADES[number];
  texto: string;
}

export interface MedioPublicacion {
  id: string;
  nombre: string;
  tipo: "imagen" | "video";
}

export interface Borrador {
  paso: Paso;
  origen?: Origen;
  seleccion?: string;
  consulta?: string;
  pestanaActividad?: "finalizadas" | "guardadas";
  fuenteConfirmada?: string;
  gpx?: { archivo: string; recorrido: GpxImportado };
  ruta: CamposRuta;
  experiencia: Experiencia;
  medios: MedioPublicacion[];
  visibilidad: typeof VISIBILIDADES[number];
}

export const CLAVE_BORRADOR = "comunidad:borrador-publicacion";
export const CLAVE_PUBLICACIONES = "comunidad:publicaciones";

export const MAX_MEDIOS = 10;
export const MAX_VIDEO = 50 * 1024 * 1024;
export const MAX_GPX = 10 * 1024 * 1024;

export function pasosDe(origen?: Origen): Paso[] {
  return ["origen", ...(origen && origen !== "manual" ? [origen] : []),
    "datos", "experiencia", "media", "vista", "creada"];
}

export function camposDe(ruta?: Partial<DatosRecorrido>): CamposRuta {
  const texto = (valor?: number) => valor === undefined ? "" : String(valor).replace(".", ",");
  return {
    nombre: ruta?.nombre ?? "", zona: ruta?.zona ?? "", tipo: ruta?.tipo ?? "", fecha: ruta?.fecha ?? "",
    km: texto(ruta?.km), subidaM: texto(ruta?.subidaM), altitudM: texto(ruta?.altitudM),
    horas: ruta?.minutos === undefined ? "" : String(Math.floor(ruta.minutos / 60)),
    minutos: ruta?.minutos === undefined ? "" : String(ruta.minutos % 60),
    catalogoId: ruta?.catalogoId,
  };
}

export function datosCatalogo(ruta: RutaCatalogo): DatosRecorrido {
  return {
    nombre: ruta.nombre, zona: ruta.zona, km: ruta.km, subidaM: ruta.desnivelM, altitudM: ruta.altitudMaxM,
    // El catálogo distingue las circulares, pero no separa las lineales de las de ida y vuelta.
    minutos: ruta.duracionMin, tipo: ruta.circular ? "Circular" : undefined, catalogoId: ruta.id,
  };
}

export function nuevoBorrador(): Borrador {
  return {
    paso: "origen", ruta: camposDe(), experiencia: { titulo: "", valoracion: 0, dificultad: "", texto: "" },
    medios: [], visibilidad: VISIBILIDADES[0],
  };
}

/** Vacío es ausencia. NaN indica un valor introducido pero inválido. */
export function numeroDeCampo(valor: string): number | undefined {
  const limpio = valor.trim();
  if (!limpio) return undefined;
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(limpio)) return NaN;
  const numero = Number(limpio.replace(",", "."));
  return Number.isFinite(numero) ? numero : NaN;
}

export function validarRuta(campos: CamposRuta): DatosRecorrido | string {
  const nombre = campos.nombre.trim();
  const km = numeroDeCampo(campos.km);
  const horas = numeroDeCampo(campos.horas);
  const minutos = numeroDeCampo(campos.minutos);
  const subidaM = numeroDeCampo(campos.subidaM);
  const altitudM = numeroDeCampo(campos.altitudM);
  if (!nombre) return "Escribe el nombre de la ruta.";
  if (km === undefined) return "Indica la distancia.";
  if ([km, horas, minutos, subidaM, altitudM].some(Number.isNaN)) {
    return "Revisa las cifras: deben ser números iguales o mayores que cero.";
  }
  const duracion = horas === undefined && minutos === undefined ? undefined : (horas ?? 0) * 60 + (minutos ?? 0);
  if (duracion !== undefined && !Number.isFinite(duracion)) return "Revisa la duración.";
  return {
    nombre, km, minutos: duracion, subidaM, altitudM, tipo: campos.tipo || undefined,
    fecha: campos.fecha || undefined, zona: campos.zona.trim() || undefined, catalogoId: campos.catalogoId,
  };
}

export function validarExperiencia({ titulo, valoracion, dificultad, texto }: Experiencia): string | undefined {
  if (!titulo.trim() || titulo.length > 80) return "Escribe un título de hasta 80 caracteres.";
  if (!Number.isInteger(valoracion) || valoracion < 1 || valoracion > 5) return "Elige una valoración de 1 a 5 estrellas.";
  if (!dificultad) return "Indica cómo de difícil te pareció la ruta.";
  if (!texto.trim() || texto.length > 1000) return "Cuenta tu experiencia en hasta 1000 caracteres.";
}

export function prepararPublicacion(borrador: Borrador, id: string, fecha: string): Publicacion | string {
  const recorrido = validarRuta(borrador.ruta);
  if (typeof recorrido === "string") return recorrido;
  const error = validarExperiencia(borrador.experiencia);
  if (error) return error;
  const { titulo, texto, valoracion, dificultad } = borrador.experiencia;
  return {
    id, fecha, titulo: titulo.trim(), texto: texto.trim(), valoracion, dificultad: dificultad || undefined,
    recorrido, medios: borrador.medios, visibilidad: borrador.visibilidad,
  };
}

export function moverMedio(lista: MedioPublicacion[], desde: number, hasta: number) {
  const medio = lista[desde];
  if (desde === hasta || !medio || !lista[hasta]) return lista;
  const orden = [...lista];
  orden.splice(desde, 1);
  orden.splice(hasta, 0, medio);
  return orden;
}

export function consejosDe(origen: Origen | undefined, dificultad: Experiencia["dificultad"]) {
  const detalle = origen === "gpx" ? "¿Dónde te habría venido bien mirar el mapa? A mí los atajos me alargan el paseo."
    : origen === "catalogo" ? "Cuenta si encontraste bien el inicio. Yo una vez empecé por el bar."
    : "Señala ese rincón que merece una parada. El bocadillo siempre sabe mejor con vistas.";
  const esfuerzo = dificultad === "Difícil" ? "Cuenta qué tramo te hizo parar a coger aire. Las piernas tienen buena memoria."
    : dificultad === "Fácil" ? "Di para quién recomendarías la ruta. Mi cuñado dice que todo es un paseíto."
    : "Cuéntanos qué llevarías la próxima vez. Yo siempre echo un par de calcetines de más.";
  return [detalle, esfuerzo, "¿Volverías? Cuenta qué harías distinto, que de los tropiezos también se aprende."];
}

export const duracion = (min: number) => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;

export function resumenRecorrido(ruta: DatosRecorrido) {
  const formato = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
  const medida = (valor: number | undefined, unidad: string) =>
    valor === undefined ? undefined : `${formato.format(valor)} ${unidad}`;
  return [
    ruta.nombre, ruta.zona, ruta.tipo, ruta.fecha?.split("-").reverse().join("/"),
    medida(ruta.km, "km"), ruta.minutos === undefined ? undefined : duracion(ruta.minutos), medida(ruta.subidaM, "m de subida"),
    medida(ruta.altitudM, "m de altitud máx."),
  ].filter(Boolean).join(" · ");
}
