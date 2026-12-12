/**
 * Cerebro del asesor: reglas puras (sin red) para elegir ruta, decidir si ir y qué llevar.
 * Los umbrales son criterios de producto, ajustables.
 */
import medidas from "../data/medidas-rutas.json";
import reglas from "../data/reglas-equipamiento.json";
import { cumulativeDistances, elevationGain, isCircular, mideDurationMin, movingAverage, totalDistance, type LatLon } from "./geo";
import { NIVELES, type Nivel } from "./niveles";
import { ZONAS } from "./peak/entender";
import type { WeatherSummary } from "./weather-summary";

export { NIVELES, type Nivel };
export type Transporte = "coche" | "transporte_publico";

export interface Medidas {
  km: number;
  desnivelM: number;
  duracionMin: number;
  altitudMaxM: number;
  /** false = se calcula ida y vuelta por el mismo camino. */
  circular: boolean;
  inicio: LatLon;
  perfil?: [km: number, altura: number][];
}

export { unirRecorrido } from "./geo";

/** `n` puntos repartidos por igual a lo largo de la línea (para pedir su altitud). */
export function muestrear(linea: readonly LatLon[], n = 100): LatLon[] {
  if (linea.length < 2) return [...linea];
  const distancias = cumulativeDistances(linea);
  const total = distancias.at(-1)!;
  let tramo = 0;
  const puntos = Math.max(2, n);
  return Array.from({ length: puntos }, (_, i) => {
    const objetivo = total * i / (puntos - 1);
    while (tramo < linea.length - 2 && distancias[tramo + 1]! < objetivo) tramo++;
    const a = linea[tramo]!, b = linea[tramo + 1]!;
    const longitud = distancias[tramo + 1]! - distancias[tramo]!;
    const t = longitud ? (objetivo - distancias[tramo]!) / longitud : 0;
    return { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
  });
}

export function medir(linea: readonly LatLon[], altitudes: number[]): Medidas {
  const metros = totalDistance(linea);
  const circular = isCircular([...linea], metros);
  const { up, down } = elevationGain(movingAverage(altitudes, 3), 4);
  const km = (metros / 1000) * (circular ? 1 : 2);
  const sube = circular ? up : up + down;
  const baja = circular ? down : up + down;
  const kmRedondeados = Math.round(km * 10) / 10;
  const alturas = circular ? altitudes : [...altitudes, ...altitudes.slice(0, -1).reverse()];
  const puntos = Math.min(alturas.length, 100);
  const perfil: Medidas["perfil"] = puntos > 1 && alturas.every(Number.isFinite)
    ? Array.from({ length: puntos }, (_, i) => {
        const indice = Math.round(i * (alturas.length - 1) / (puntos - 1));
        return [Math.round(kmRedondeados * 100 * indice / (alturas.length - 1)) / 100, Math.round(alturas[indice]!)];
      })
    : undefined;
  return {
    km: kmRedondeados,
    perfil,
    desnivelM: Math.round(sube / 10) * 10,
    duracionMin: mideDurationMin(km, sube, baja),
    altitudMaxM: Math.round(Math.max(...altitudes)),
    circular,
    inicio: linea[0]!,
  };
}

/** Cuánto se aleja una ruta de lo pedido: 0 es ideal. */
export function ajuste(m: Pick<Medidas, "km" | "desnivelM">, nivel: Nivel): number {
  const n = NIVELES[nivel];
  const ideal = (n.minKm + n.maxKm) / 2;
  const fueraKm = Math.max(0, n.minKm - m.km, m.km - n.maxKm);
  const fueraDesnivel = Math.max(0, m.desnivelM - n.maxDesnivel);
  return Math.abs(m.km - ideal) / ideal + fueraKm + fueraDesnivel / 100;
}

export type RutaMedida = Medidas & { id: string; nombre: string; zona: string };

const cabe = (m: Medidas, nivel: Nivel) => {
  const n = NIVELES[nivel];
  return m.km >= n.minKm && m.km <= n.maxKm && m.desnivelM <= n.maxDesnivel;
};

function zonasPorCercania(zona: string): string[] {
  const origen = ZONAS.find((z) => z.zona === zona);
  if (!origen) return [];
  const d = (z: { lat: number; lon: number }) => (z.lat - origen.lat) ** 2 + ((z.lon - origen.lon) * 0.77) ** 2;
  return ZONAS.filter((z) => z.zona !== zona).sort((a, b) => d(a) - d(b)).map((z) => z.zona);
}

/**
 * Las tres rutas que mejor encajan. Nunca se queda sin respuesta: si en la zona no hay,
 * salta a la más cercana, y si no hay de ese ritmo, da la que más se acerca y lo avisa.
 */
export function elegir(zona: string, nivel: Nivel, todas = medidas as RutaMedida[]): { rutas: RutaMedida[]; aviso: string } {
  const avisos: string[] = [];
  const deZona = (z: string) => todas.filter((r) => r.zona === z);
  let usada = zona;
  let pool = zona ? deZona(zona) : todas;
  if (pool.length === 0) {
    usada = zonasPorCercania(zona).find((z) => deZona(z).length > 0) ?? "";
    pool = usada ? deZona(usada) : todas;
    avisos.push(`En ${zona} todavía no tengo rutas. Lo más cerca que tengo es ${usada || "esto"}.`);
  }
  const encajan = pool.filter((r) => cabe(r, nivel));
  if (encajan.length === 0 && usada) {
    const otra = zonasPorCercania(usada).find((z) => deZona(z).some((r) => cabe(r, nivel)));
    avisos.push(`En ${usada} no tengo ninguna de ritmo ${nivel}; esta es la que más se le acerca.${otra ? ` Si no te importa moverte, en ${otra} sí tengo.` : ""}`);
  }
  const rutas = [...(encajan.length > 0 ? encajan : pool)].sort((a, b) => ajuste(a, nivel) - ajuste(b, nivel)).slice(0, 3);
  return { rutas, aviso: avisos.join(" ") };
}

export type Veredicto = "ve" | "cuidado" | "no_vayas";

const RANGO_VEREDICTO = { ve: 0, cuidado: 1, no_vayas: 2 } as const;

type Puntuada = { veredicto: Veredicto; medidas: Pick<Medidas, "km" | "desnivelM"> };

/** Primero la que mejor tiempo tiene; a igualdad, la que más se ajusta al ritmo. */
export function ordenar<T extends Puntuada>(opciones: readonly T[], nivel: Nivel): T[] {
  return [...opciones].sort((a, b) => RANGO_VEREDICTO[a.veredicto] - RANGO_VEREDICTO[b.veredicto] || ajuste(a.medidas, nivel) - ajuste(b.medidas, nivel));
}

const enKm = (km: number) => `${km.toLocaleString("es-ES")} km`;

/** Frases que explican por qué sale cada ruta y en qué puesto. `opciones` ya viene ordenada. */
export function porQue(
  opciones: readonly (Puntuada & { medidas: Pick<Medidas, "km" | "desnivelM">; zona: string })[],
  zonaPedida: string,
  nivel: Nivel,
  transporte?: Transporte,
): string[][] {
  const n = NIVELES[nivel];
  const primera = opciones[0];
  return opciones.map(({ medidas: m, zona, veredicto }, i) => {
    const frases: string[] = [];
    frases.push(!zonaPedida ? `Me has dejado elegir sierra: esta es de ${zona}.`
      : zona === zonaPedida ? `Está en ${zona}, la sierra que buscábamos.`
      : `No está en ${zonaPedida}: es de ${zona}, lo más cerca que tengo.`);
    const horquilla = `tu ritmo ${nivel} (de ${n.minKm} a ${n.maxKm} km)`;
    frases.push(m.km < n.minKm ? `Con ${enKm(m.km)} se queda corta para ${horquilla}.`
      : m.km > n.maxKm ? `Con ${enKm(m.km)} se pasa de larga para ${horquilla}.`
      : `Sus ${enKm(m.km)} entran en ${horquilla}.`);
    frases.push(m.desnivelM > n.maxDesnivel
      ? `Sube ${m.desnivelM} m, ${m.desnivelM - n.maxDesnivel} m más de los ${n.maxDesnivel} que pongo de tope.`
      : `Sube ${m.desnivelM} m, sin pasar del tope de ${n.maxDesnivel} m.`);
    if (opciones.length === 1) frases.push("No tengo otra que encaje mejor, así que no hay con qué compararla.");
    else if (i === 0) frases.push(opciones.some((o) => RANGO_VEREDICTO[o.veredicto] > RANGO_VEREDICTO[veredicto])
      ? "La pongo primera porque ese día el tiempo la trata mejor que a otras."
      : "Con el tiempo salen parecidas; la pongo primera porque es la que más se ajusta a tu ritmo.");
    else frases.push(RANGO_VEREDICTO[veredicto] > RANGO_VEREDICTO[primera!.veredicto]
      ? "Va detrás porque ese día el tiempo pinta peor que en la primera."
      : "Va detrás porque se ajusta un poco peor a tu ritmo que la primera.");
    // El transporte no decide la ruta (no tenemos horarios ni paradas): se dice claro.
    if (transporte === "transporte_publico") frases.push("Vas en transporte público y no sé si llega hasta la salida: compruébalo antes.");
    return frases;
  });
}

/** Aviso si la hora pedida es de hoy y ya ha pasado. */
export function avisoHoraPasada(fecha: string, hora: string, ahora = new Date()): string {
  const partes = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" }).format(ahora);
  const [hoy, ya] = partes.split(" ") as [string, string];
  return fecha === hoy && hora < ya ? `Ojo: las ${hora} de hoy ya han pasado. Si ibas a salir más tarde o mañana, dímelo y lo recalculo.` : "";
}

export function decidir(r: WeatherSummary["resumen"], cielos: string[]): { veredicto: Veredicto; motivos: string[] } {
  const graves: string[] = [];
  if (cielos.some((c) => c.includes("tormenta"))) graves.push("Hay tormenta prevista en las horas de la ruta.");
  if (cielos.some((c) => c === "nieve fuerte" || c === "chubascos de nieve fuertes")) graves.push("Se espera nevada fuerte.");
  if (r.lluvia.mm_total >= 5) graves.push(`Se esperan unos ${r.lluvia.mm_total} mm de lluvia: piedra resbaladiza y barrancos peligrosos.`);
  if (r.viento.rachas_max_kmh >= 70) graves.push(`Rachas de viento de ${Math.round(r.viento.rachas_max_kmh)} km/h.`);
  if (r.temperatura.sensacion_max_c >= 36) graves.push(`Sensación de ${Math.round(r.temperatura.sensacion_max_c)} °C: riesgo de golpe de calor.`);
  if (graves.length > 0) return { veredicto: "no_vayas", motivos: [...graves, ...r.avisos] };
  const b = r.banderas;
  const dudas = b.riesgo_lluvia || b.viento_fuerte || b.calor || b.frio || b.poca_luz || cielos.some((c) => c.includes("nieve") || c.includes("helada"));
  return { veredicto: dudas ? "cuidado" : "ve", motivos: r.avisos };
}

type HoraPrevista = WeatherSummary["horas"][number];

/** Si a la previsión le faltan datos, nunca se dice "ve". */
export function exigirDatos(d: { veredicto: Veredicto; motivos: string[] }, horas: HoraPrevista[]): { veredicto: Veredicto; motivos: string[] } {
  const incompleta = !horas.length || horas.some((h) => h.temp_c === null || h.viento_kmh === null || (h.precip_mm === null && h.prob_lluvia_pct === null));
  if (!incompleta) return d;
  return { veredicto: d.veredicto === "ve" ? "cuidado" : d.veredicto, motivos: [...d.motivos, "A la previsión le faltan datos: compruébala en AEMET antes de salir."] };
}

type Cond = { campo: string; op: string; valor: unknown };
type Regla = { equipo: string; nombre: string; condiciones: { todas?: Cond[]; alguna?: Cond[] }; prioridad: string; frase: string; peso: number };
export type Pieza = { nombre: string; frase: string; prioridad: string };

/** Un dato que no conocemos (terreno, fuentes, cobertura…) nunca activa una regla. */
function cumple(c: Cond, ctx: unknown): boolean {
  const v = c.campo.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], ctx);
  if (v === undefined || v === null) return false;
  const lista = Array.isArray(c.valor) ? c.valor : [c.valor];
  if (c.op === "=") return v === c.valor;
  if (c.op === "!=") return v !== c.valor;
  if (c.op === "en") return lista.includes(v);
  if (c.op === "contiene_alguno") return Array.isArray(v) && v.some((x) => lista.includes(x));
  if (c.op === "no_contiene_ninguno") return Array.isArray(v) && !v.some((x) => lista.includes(x));
  const a = Number(v), b = Number(c.valor);
  return c.op === ">" ? a > b : c.op === ">=" ? a >= b : c.op === "<" ? a < b : c.op === "<=" ? a <= b : false;
}

const ORDEN = ["imprescindible", "recomendado", "opcional"];

export function equipamiento(clima: WeatherSummary["resumen"], m: Medidas, transporte: Transporte): Pieza[] {
  const ctx = {
    clima,
    ruta: { distancia_km: m.km, desnivel_pos_m: m.desnivelM, desnivel_neg_m: m.desnivelM },
    viaje: { transporte, duracion_h: m.duracionMin / 60 },
  };
  const elegidas = new Map<string, Regla>();
  for (const r of reglas as Regla[]) {
    const { todas = [], alguna = [] } = r.condiciones;
    if (!todas.every((c) => cumple(c, ctx)) || (alguna.length > 0 && !alguna.some((c) => cumple(c, ctx)))) continue;
    const previa = elegidas.get(r.equipo);
    if (!previa || r.peso > previa.peso) elegidas.set(r.equipo, r);
  }
  const litros = Math.max(1, Math.ceil((m.duracionMin / 60) * (clima.banderas.calor ? 0.75 : 0.5) * 2) / 2);
  const basicas: Pieza[] = [
    { nombre: "Calzado de montaña con buena suela", frase: "Si hay piedra suelta, mejor bota de caña.", prioridad: "imprescindible" },
    { nombre: `Agua: ${litros.toLocaleString("es-ES")} litros o más`, frase: "No sé si hay fuentes por el camino, así que sal con toda.", prioridad: "imprescindible" },
  ];
  const resto = [...elegidas.values()]
    .filter((r) => r.equipo !== "agua_extra")
    .sort((a, b) => ORDEN.indexOf(a.prioridad) - ORDEN.indexOf(b.prioridad) || b.peso - a.peso)
    .map((r) => ({
      nombre: r.nombre,
      // La regla habla de anochecer; si la poca luz es por madrugar, se dice así.
      frase: r.equipo === "frontal" && clima.luz.empieza_antes_de_amanecer && clima.luz.margen_atardecer_min >= 60
        ? "Sales antes de que amanezca: lleva el frontal para los primeros minutos."
        : r.frase,
      prioridad: r.prioridad,
    }));
  return [...basicas, ...resto];
}
