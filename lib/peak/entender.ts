/** Entiende respuestas escritas a mano (sin IA): busca palabras conocidas en la frase. */
import type { Nivel, Transporte } from "../asesor";

export interface Plan {
  zona?: string;
  fecha?: string;
  hora?: string;
  nivel?: Nivel;
  transporte?: Transporte;
}
export type Clave = keyof Plan;

export const llano = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[’']/g, " ").trim();

/** Zonas con rutas: punto aproximado y nombres por los que se las conoce. */
export const ZONAS: { zona: string; lat: number; lon: number; alias: RegExp }[] = [
  { zona: "Serra Calderona", lat: 39.72, lon: -0.46, alias: /calderona|garbi|porta.?coeli/ },
  { zona: "Serra d'Espadà", lat: 39.9, lon: -0.37, alias: /espada|eslida|ahin|chovar/ },
  { zona: "Penyagolosa", lat: 40.22, lon: -0.35, alias: /pen?n?y?a?golosa|penagolosa|vistabella/ },
  { zona: "Desert de les Palmes", lat: 40.08, lon: 0.02, alias: /desert|palmes|palmas|benicass?im/ },
  { zona: "Alto Palancia", lat: 39.87, lon: -0.57, alias: /palancia|segorbe|viver|jerica|montanejos/ },
  { zona: "Rincón de Ademuz", lat: 40.06, lon: -1.29, alias: /ademuz/ },
  { zona: "Chulilla y Los Serranos", lat: 39.66, lon: -0.89, alias: /chulilla|serranos|chelva|calles/ },
  { zona: "Albufera y Devesa", lat: 39.33, lon: -0.32, alias: /albufera|devesa|saler/ },
  { zona: "Serra de Mariola", lat: 38.72, lon: -0.55, alias: /mariola|bocairent|agres/ },
  { zona: "Puig Campana y Aitana", lat: 38.63, lon: -0.22, alias: /puig campana|aitana|finestrat/ },
  { zona: "Montgó", lat: 38.81, lon: 0.14, alias: /montgo\b|denia|javea|xabia/ },
];

export function zonaMasCercana(lat: number, lon: number): string {
  const d = (z: { lat: number; lon: number }) => (z.lat - lat) ** 2 + ((z.lon - lon) * 0.77) ** 2;
  return [...ZONAS].sort((a, b) => d(a) - d(b))[0]!.zona;
}

const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const IGUAL = /me da (lo mismo|igual)|\bigual\b|cualquier|lo que sea|donde sea|como sea|no (lo )?se\b|tu (decides|mismo|eliges)|sorprendeme/;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const sumar = (hoy: string, n: number) => { const d = new Date(`${hoy}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const hasta = (hoy: string, dia: number) => sumar(hoy, (dia - new Date(`${hoy}T12:00:00Z`).getUTCDay() + 7) % 7);

function fecha(t: string, hoy: string, preguntada: boolean): string | undefined {
  // "por la mañana" habla de la hora, no de mañana.
  const s = t.replace(/(por|de|a) la manana|primera hora de la manana/g, " ");
  if (/pasado manana/.test(s)) return sumar(hoy, 2);
  if (/\bmanana\b/.test(s)) return sumar(hoy, 1);
  if (/\bhoy\b/.test(s)) return hoy;
  // "el sábado que viene" dicho en sábado es el de la semana siguiente, no hoy.
  const proximo = (d: number) => { const f = hasta(hoy, d); return f === hoy && /que viene|proximo|siguiente/.test(s) ? sumar(f, 7) : f; };
  const dia = DIAS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(s));
  if (dia >= 0) return proximo(dia);
  if (/fin de semana|finde/.test(s)) return proximo(6);
  const m = s.match(new RegExp(`\\b(\\d{1,2}) (?:de )?(${MESES.join("|")})`)) ?? s.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  const solo = s.match(/\b(?:el|dia) (\d{1,2})\b/) ?? (preguntada ? s.match(/^(\d{1,2})$/) : null);
  if (!m && !solo) return undefined;
  const numero = Number((m ?? solo)![1]);
  const [anio, mes] = hoy.split("-").map(Number) as [number, number];
  let mm = m ? (MESES.indexOf(m[2]!) + 1 || Number(m[2])) : mes;
  const armar = (a: number) => iso(new Date(Date.UTC(a, mm - 1, numero, 12)));
  if (armar(anio) >= hoy) return armar(anio);
  if (!m) mm += 1;
  return armar(m ? anio + 1 : anio);
}

function hora(t: string, preguntada: boolean): string | undefined {
  const m = t.match(/\ba las? (\d{1,2})(?:[:.h](\d{2}))?( y media)?/) ?? t.match(/\b(\d{1,2})[:.h](\d{2})\b/) ?? t.match(/\b(\d{1,2}) ?h(?:oras)?\b/) ??
    (preguntada ? t.match(/\b(\d{1,2})(?:[:.](\d{2}))?( y media)?\b/) : null);
  if (m) {
    let h = Number(m[1]);
    if (h < 6 || (h < 12 && /tarde/.test(t))) h += 12;
    return h <= 23 ? `${String(h).padStart(2, "0")}:${m[2] ?? (m[3] ? "30" : "00")}` : undefined;
  }
  if (/mediodia/.test(t)) return "12:00";
  if (/temprano|pronto|madrug|primera hora|amanecer/.test(t)) return "08:30";
  if (/por la tarde|despues de comer/.test(t)) return "15:00";
  if (/por la manana/.test(t) || (preguntada && /\bmanana\b/.test(t))) return "09:00";
  return undefined;
}

function nivel(t: string, preguntada: boolean): Nivel | undefined {
  const km = t.match(/(\d{1,2}) ?(?:km|kilometros)/) ?? (preguntada ? t.match(/^(?:unos )?(\d{1,2})$/) : null);
  if (km) return Number(km[1]) <= 10 ? "tranquilo" : Number(km[1]) <= 16 ? "normal" : "fuerte";
  if (/tranqui|facil|suave|cortit|corta|poco|principiante|ninos|flojo|\bmal\b|paseo/.test(t)) return "tranquilo";
  if (/fuerte|\bdur[ao]\b|exigente|\bcana\b|larga|en forma|muy bien|dificil/.test(t)) return "fuerte";
  if (/normal|\bmedi[ao]\b|regular|intermedi/.test(t) || (preguntada && /\bbien\b/.test(t))) return "normal";
  return undefined;
}

function transporte(t: string): Transporte | undefined {
  if (/sin coche|no tengo coche|\bbus\b|autobus|\btren\b|\bmetro\b|transporte|publico|tranvia/.test(t)) return "transporte_publico";
  if (/coche|conduc|\bmoto\b|\bcar\b/.test(t)) return "coche";
  return undefined;
}

/** Lo que se ha entendido de la frase. `pregunta` es lo que se acaba de preguntar. */
export function entender(texto: string, pregunta: Clave | null, hoy: string): Plan {
  const t = llano(texto);
  const plan: Plan = {
    zona: ZONAS.find((z) => z.alias.test(t))?.zona,
    fecha: fecha(t, hoy, pregunta === "fecha"),
    hora: hora(t, pregunta === "hora"),
    nivel: nivel(t, pregunta === "nivel"),
    transporte: transporte(t),
  };
  if (pregunta && plan[pregunta] === undefined && IGUAL.test(t)) {
    const porDefecto: Required<Plan> = { zona: "", fecha: hasta(hoy, 6), hora: "09:00", nivel: "normal", transporte: "coche" };
    Object.assign(plan, { [pregunta]: porDefecto[pregunta] });
  }
  return Object.fromEntries(Object.entries(plan).filter(([, v]) => v !== undefined)) as Plan;
}

/** El pueblo o ciudad que queda al quitar el relleno de la frase. */
export function lugarEn(texto: string): string {
  return texto.replace(/[.,;!?¿¡]/g, " ")
    .replace(/\b(quiero|quisiera|me apetece|me gustar[ií]a|ir|andar|caminar|algo|una ruta|ruta|cerca|alrededor|por|en|a|al|de|del|la zona|zona|los|las|el|la)\b/gi, " ")
    .replace(/\s+/g, " ").trim();
}
