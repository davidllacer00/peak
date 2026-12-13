import type { DatosRecorrido, Experiencia, MedioPublicacion, VISIBILIDADES } from "./publicar";
import { PERSONAS, RUTAS_DEMO } from "./datos";

export const personasPorId = new Map(PERSONAS.map((persona) => [persona.id, persona]));
export const rutasPorId = new Map(RUTAS_DEMO.map((ruta) => [ruta.id, ruta]));

export function coincide(texto: string, consulta: string) {
  const normalizar = (valor: string) => valor.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  return normalizar(texto).includes(normalizar(consulta.trim()));
}

export function alternar(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((actual) => actual !== id) : [...ids, id];
}

export interface Publicacion {
  id: string;
  autor?: string;
  texto: string;
  ruta?: string;
  fecha: string;
  titulo?: string;
  valoracion?: number;
  dificultad?: Exclude<Experiencia["dificultad"], "">;
  recorrido?: DatosRecorrido;
  medios?: MedioPublicacion[];
  visibilidad?: typeof VISIBILIDADES[number];
}

export const PUBLICACIONES: Publicacion[] = [
  { id: "p1", autor: "marta", ruta: RUTAS_DEMO[0]?.id, texto: "Madrugué para ver cómo salía el sol sobre el Bovalar. El tramo entre pinos fue mi favorito.", fecha: "2026-12-10" },
  { id: "p2", autor: "jordi", ruta: RUTAS_DEMO[2]?.id, texto: "Hoy tocó Garbí con bocadillo y parada larga en el mirador. ¿Quién se apunta la próxima vez?", fecha: "2026-12-09" },
  { id: "p3", autor: "lucia", ruta: RUTAS_DEMO[4]?.id, texto: "Volví al Alto Palancia. Esta vez llevé la cámara y me quedé un buen rato junto al agua.", fecha: "2026-12-08" },
];

export const GRUPOS = [
  { id: "amanecer", nombre: "Cumbres al alba", descripcion: "Madrugamos para ver salir el sol entre pinos.", miembros: ["marta", "nuria"], ruta: RUTAS_DEMO[6]?.id, salida: "Domingo 20 de diciembre · 8:00" },
  { id: "calderona", nombre: "Calderona sin prisa", descripcion: "Rutas en compañía y tiempo para el almuerzo.", miembros: ["jordi", "lucia", "marta"], ruta: RUTAS_DEMO[2]?.id, salida: "Sábado 19 de diciembre · 9:30" },
  { id: "espadan", nombre: "Entre alcornoques", descripcion: "Caminamos por Espadán, también con perro.", miembros: ["andreu", "nuria", "jordi"], ruta: RUTAS_DEMO[7]?.id, salida: "Domingo 27 de diciembre · 9:00" },
];

export interface Mensaje {
  id: string;
  autor?: string;
  texto?: string;
  ruta?: string;
  fecha?: string;
}

export interface Conversacion {
  id: string;
  nombre: string;
  grupo: boolean;
  noLeidos: number;
  mensajes: Mensaje[];
}

export const CONVERSACIONES: Conversacion[] = [
  { id: "marta", nombre: "Marta Ferrer", grupo: false, noLeidos: 1, mensajes: [
    { id: "m1", autor: "marta", texto: "¡Hola! ¿Has hecho alguna ruta por Penyagolosa?" },
    { id: "m2", autor: "marta", fecha: "2026-12-12T09:24:00Z", ruta: RUTAS_DEMO[0]?.id },
  ] },
  { id: "jordi", nombre: "Jordi Pla", grupo: false, noLeidos: 0, mensajes: [
    { id: "m1", autor: "jordi", fecha: "2026-12-12T08:15:00Z", texto: "Si vas al Garbí, guarda tiempo para el mirador." },
  ] },
  ...GRUPOS.map((grupo, indice) => ({
    id: grupo.id,
    nombre: grupo.nombre,
    grupo: true,
    noLeidos: indice === 1 ? 2 : 0,
    mensajes: [
      { id: "m1", autor: grupo.miembros[0], texto: `¡Ya tenemos fecha! ${grupo.salida}.` },
      { id: "m2", autor: grupo.miembros[1], texto: "¡Me apunto! Dejo aquí la ruta.", fecha: `2026-12-11T1${indice + 6}:00:00Z`, ruta: grupo.ruta },
    ],
  })),
];

export const CHAT_PERSONAS: Conversacion[] = PERSONAS.map(({ id, nombre }) =>
  CONVERSACIONES.find((conversacion) => conversacion.id === id)
  ?? { id, nombre, grupo: false, noLeidos: 0, mensajes: [] });

const formatoFecha = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });
export const fechaCorta = (fecha: string) => formatoFecha.format(new Date(fecha));

export function idLocal() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (numero) => numero.toString(36)).join("-");
}
