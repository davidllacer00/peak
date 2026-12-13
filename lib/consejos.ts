/**
 * Consejos del Tío Pepe para una ruta: generales, qué llevar y cómo pinta el día. Reglas puras, sin IA:
 * salen de las medidas de la ruta, de su sierra y de la previsión. Nada de fuentes, bares ni sitios concretos
 * que PEAK no tenga comprobados.
 */
import type { Pieza, Veredicto } from "./asesor";
import type { WeatherSummary } from "./weather-summary";

export interface DatosConsejo {
  id: string;
  zona: string;
  /** Total si está medida; si no, el recorrido de OpenStreetMap (solo ida). */
  km: number;
  /** Solo en rutas medidas. */
  desnivelM?: number;
  duracionMin?: number;
  altitudMaxM?: number;
  circular?: boolean;
  /** Sendero de varios días (un GR o más de 30 km). */
  variosDias?: boolean;
}

export interface Consejo { titulo: string; texto: string; }

/** Siempre la misma frase para la misma ruta, pero distinta entre rutas. */
function variante<T>(id: string, sal: number, opciones: readonly T[]): T {
  let h = sal;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return opciones[h % opciones.length]!;
}

const n = (x: number) => x.toLocaleString("es-ES", { maximumFractionDigits: 1 });
const horas = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} horas`;
};

const ZONAS: Record<string, { terreno: Consejo; extra: Pieza }> = {
  "Penyagolosa": {
    terreno: { titulo: "Esto es el techo de Castellón", texto: "Aquí arriba no hace el tiempo de la playa. En invierno puede haber nieve o hielo en las umbrías, y eso no se pisa como la arena. Yo lo sé porque me caí en el 87. Con estilo, eso sí." },
    extra: { nombre: "Capa de abrigo, aunque haga sol abajo", frase: "Esto es montaña de verdad: el forro va en la mochila todo el año.", prioridad: "imprescindible" },
  },
  "Serra d'Espadà": {
    terreno: { titulo: "Rodeno y alcornoques", texto: "La piedra roja de aquí, mojada o con musgo, resbala como el suelo de mi cocina. Bajando, pasos cortos y sin hacerte el valiente. Y los alcornoques se miran, no se pelan." },
    extra: { nombre: "Suela que agarre de verdad", frase: "La zapatilla lisa del gimnasio, para el gimnasio.", prioridad: "imprescindible" },
  },
  "Serra Calderona": {
    terreno: { titulo: "La Calderona no perdona en verano", texto: "Está al lado de València y por eso se confían. Luego el sol pega en el rodeno y vienen las caras largas. En verano, a primera hora o no vengas. En fin de semana, madruga también para aparcar." },
    extra: { nombre: "Gorra y crema", frase: "Hay tramos de sombra y tramos de sartén, y no avisan.", prioridad: "recomendado" },
  },
  "Desert de les Palmes": {
    terreno: { titulo: "De desierto tiene el sol", texto: "Vistas al mar de postal, pero hay mucho tramo al descubierto y con la humedad de la costa se suda el doble. Quien dice «si corre brisa» luego me pide agua." },
    extra: { nombre: "Gorra y crema", frase: "La brisa engaña: te quemas sin enterarte.", prioridad: "recomendado" },
  },
  "Alto Palancia": {
    terreno: { titulo: "Interior, que no es la costa", texto: "Por la mañana fresco y a mediodía calor. Vístete por capas, como las cebollas y como mi suegra, que no se quita la rebeca ni en agosto." },
    extra: { nombre: "Una capa de quita y pon", frase: "Entre la sombra y el solano hay diez grados de diferencia.", prioridad: "recomendado" },
  },
  "Rincón de Ademuz": {
    terreno: { titulo: "Lejos, alto y tranquilo", texto: "El Rincón está metido entre Teruel y Cuenca: las mañanas pelan y no hay un servicio en cada esquina. Llega con el depósito lleno y el bocadillo hecho." },
    extra: { nombre: "Depósito lleno y comida comprada", frase: "Allí no cuentes con encontrar algo abierto al pasar.", prioridad: "recomendado" },
  },
  "Chulilla y Los Serranos": {
    terreno: { titulo: "Tierra de cañones", texto: "Precioso, pero en los barrancos en verano te cueces como un arroz. Si ha llovido aguas arriba, ojo con el río: no se cruza por mis huevos, se da la vuelta." },
    extra: { nombre: "Calzado que aguante piedra y humedad", frase: "Junto al río la roca está pulida y traicionera.", prioridad: "recomendado" },
  },
  "Puig Campana y Aitana": {
    terreno: { titulo: "Caliza y piedra suelta", texto: "Aquí se juega en primera división. Piedra suelta, pendiente y poca sombra. El que baja mirando el móvil baja antes, pero rodando." },
    extra: { nombre: "Tobillo bien sujeto", frase: "Con tanta piedra suelta, mejor bota que zapatilla blanda.", prioridad: "recomendado" },
  },
  "Serra de Mariola": {
    terreno: { titulo: "La sierra de las hierbas", texto: "Huele a gloria, pero las plantas se huelen y no se arrancan. Verás que hay fuentes y neveras antiguas: la fuente puede ir seca, así que tú sal con tu agua." },
    extra: { nombre: "Agua desde casa", frase: "No te la juegues a que la fuente mane.", prioridad: "recomendado" },
  },
  "Montgó": {
    terreno: { titulo: "El Montgó parece de paseo y no lo es", texto: "Se ve desde el apartamento y la gente sube en chanclas. Es piedra, sol y poca sombra. Yo también lo veo desde la tumbona y le tengo un respeto." },
    extra: { nombre: "Gorra y crema", frase: "Casi no hay dónde esconderse del sol.", prioridad: "imprescindible" },
  },
  "Albufera y Devesa": {
    terreno: { titulo: "Llano no es lo mismo que fácil", texto: "Aquí no hay cuestas, hay sol, humedad y mosquitos con carrera universitaria. Repelente, gorra y sin salirte de las sendas, que la duna se cuida." },
    extra: { nombre: "Repelente de mosquitos", frase: "Sobre todo al atardecer, que salen en cuadrilla.", prioridad: "recomendado" },
  },
};

export function consejosGenerales(r: DatosConsejo): Consejo[] {
  const lista: Consejo[] = [];
  const v = <T,>(sal: number, o: readonly T[]) => variante(r.id, sal, o);

  if (r.variosDias && r.duracionMin === undefined) lista.push({ titulo: "Esto va por etapas", texto: `Unos ${n(r.km)} km de trazado: no es de un día. Reparte etapas y ten cerrado dónde duermes antes de salir, que improvisar cama en el monte solo le queda bien a las cabras.` });
  else if (r.circular === false) lista.push({ titulo: "Ojo, que no es circular", texto: v(1, [
    `Se va y se vuelve por el mismo sitio: ${n(r.km)} km en total. Ponte una hora de darte la vuelta y cúmplela, aunque «falte poquito».`,
    `Son ${n(r.km)} km contando la vuelta. Mi cuñado solo contó la ida y aún le estamos esperando con la paella.`,
    `Lo que andes hacia allá te lo tragas de vuelta, ${n(r.km)} km entre todo. Date la vuelta cuando lleves la mitad del tiempo, no la mitad de las ganas.`,
  ]) });
  else if (r.circular) lista.push({ titulo: "Circular, como la tortilla", texto: v(2, [
    `${n(r.km)} km y acabas donde has aparcado. Decide antes en qué sentido la haces y no lo cambies a mitad porque «por aquí ataja».`,
    `Vuelta redonda de ${n(r.km)} km. Los atajos me los conozco: acaban en zarzas y en el 112.`,
    `${n(r.km)} km sin repetir paisaje. Fíjate bien en los cruces, que en una circular el que se despista sale por otro pueblo.`,
  ]) });
  else lista.push({ titulo: "Mírate bien el recorrido", texto: `El trazado mide unos ${n(r.km)} km y PEAK aún no la ha medido a pie de obra. Si es de ida y vuelta, son el doble. Compruébalo antes de salir, máquina.` });

  if (r.duracionMin !== undefined) {
    const t = horas(r.duracionMin);
    lista.push(r.duracionMin >= 480 ? { titulo: "Esto no es de una sentada", texto: `Unas ${t} andando, sin contar el almuerzo. En invierno ni hay tanto día. Pártela en dos o sal de noche sabiendo lo que haces, que no es lo mismo.` }
      : r.duracionMin >= 300 ? { titulo: "Día entero", texto: v(3, [`Unas ${t} de marcha, más paradas. Sal temprano: el que sale a las once cena en el monte.`, `Calcula ${t} andando y súmale el almuerzo, que es sagrado. A las once ya no se sale.`]) }
      : r.duracionMin >= 150 ? { titulo: "Media jornada bien echada", texto: v(4, [`Unas ${t}. Da para almorzar arriba y llegar a comer, si no te enrollas haciendo fotos.`, `${t[0]!.toUpperCase()}${t.slice(1)} más o menos. Perfecta para quedar bien sin destrozarte.`]) }
      : { titulo: "Cortita, pero no te confíes", texto: v(5, [`Unas ${t}. Los esguinces no preguntan cuánto dura la ruta.`, `${t[0]!.toUpperCase()}${t.slice(1)}. Para estrenar botas está bien; para estrenar chanclas, no.`]) });
  }

  if (r.desnivelM !== undefined && r.km > 0) {
    const porKm = r.desnivelM / r.km;
    if (porKm >= 60) lista.push({ titulo: "Pica para arriba de verdad", texto: `${n(r.desnivelM)} m de subida en ${n(r.km)} km. Empieza a ritmo de abuelo: el que arranca como un cohete llega como una alpargata.` });
    else if (r.desnivelM >= 700) lista.push({ titulo: "La subida va por dentro", texto: `No es una pared, pero suma ${n(r.desnivelM)} m a lo tonto. Reserva piernas para el final, que es cuando duelen.` });
    else if (porKm < 25) lista.push({ titulo: "De subir, poquito", texto: `${n(r.desnivelM)} m repartidos en ${n(r.km)} km. El peligro aquí es pasarse de listo con la distancia, que en llano también se revienta.` });
    else lista.push({ titulo: "Sube lo justo", texto: `${n(r.desnivelM)} m de desnivel. Si puedes ir hablando mientras subes, vas bien. Si solo puedes pensar en tu cuñado, afloja.` });
  }

  const zona = ZONAS[r.zona];
  if (zona) lista.push(zona.terreno);
  return lista;
}

/** Lo que llevarías cualquier día a esta ruta; `dia` añade y cambia según la previsión. */
export function equipoDeRuta(r: DatosConsejo, dia?: Pieza[]): (Pieza & { porElDia?: boolean })[] {
  // Sin medir, se calcula una jornada: nadie carga el agua de varios días de golpe.
  const tiempo = r.duracionMin ?? Math.min(Math.round(r.km * 20), 480);
  const h = tiempo / 60;
  const litros = Math.max(1, Math.ceil(h * 0.5 * 2) / 2);
  const larga = h >= 5, dura = (r.desnivelM ?? 0) >= 700;
  const base: Pieza[] = [
    { nombre: larga || dura ? "Bota de media caña" : "Zapatilla de montaña o bota ligera", frase: larga || dura ? "Para tantas horas, el tobillo sujeto. Y estrenadas no, que luego salen ampollas como garbanzos." : "Con suela de montaña vas sobrado. Las de vestir las dejas en casa.", prioridad: "imprescindible" },
    { nombre: `Agua: ${n(litros)} litros o más`, frase: "No me fío de las fuentes ni de mi cuñado. Sal con toda.", prioridad: "imprescindible" },
    h >= 3.5 ? { nombre: "Comida de ruta", frase: "Bocadillo como Dios manda y algo de picar. Sin gasolina no sube ni el Ferrari.", prioridad: "imprescindible" }
      : { nombre: "Algo de picar", frase: "Unos frutos secos y una fruta. El bocata, si te lo pide el cuerpo, también.", prioridad: "recomendado" },
    { nombre: "Botiquín básico", frase: "Tiritas y algo para ampollas. No pesa y te salva el día.", prioridad: "imprescindible" },
    { nombre: "Móvil cargado y el recorrido descargado", frase: "Allí donde te pierdas no habrá cobertura, ya te lo digo yo.", prioridad: "imprescindible" },
  ];
  if (dura) base.push({ nombre: "Bastones", frase: "En la bajada las rodillas te harán la ola.", prioridad: "recomendado" });
  if (larga) base.push(
    { nombre: "Linterna frontal", frase: "Cualquier retraso y se te hace de noche. Y la linterna del móvil no cuenta.", prioridad: "imprescindible" },
    { nombre: "Batería externa", frase: "El GPS se merienda el móvil.", prioridad: "recomendado" },
  );
  const zona = ZONAS[r.zona];
  if (zona) base.push(zona.extra);
  if (!dia) return base;

  const clave = (nombre: string) => nombre.startsWith("Agua") ? "agua" : /^(Bota|Zapatilla|Calzado)/.test(nombre) ? "calzado" : nombre.startsWith("Mapa") ? "Móvil cargado y el recorrido descargado" : nombre;
  const todo = new Map<string, Pieza & { porElDia?: boolean }>(base.map((p) => [clave(p.nombre), p]));
  const ORDEN = ["imprescindible", "recomendado", "opcional"];
  // El forro del parte ya cubre la capa de abrigo de la sierra: no se pide dos veces.
  if (dia.some((p) => p.nombre.startsWith("Forro polar"))) todo.delete("Capa de abrigo, aunque haga sol abajo");
  for (const p of dia) {
    const k = clave(p.nombre);
    const ya = todo.get(k);
    // Con previsión mandan su agua (cuenta el calor) y sus avisos; el calzado y el mapa de la ruta se quedan.
    if (ya && (k === "calzado" || k === "Móvil cargado y el recorrido descargado")) continue;
    if (k === "agua" && ya?.nombre === p.nombre) continue;
    // Solo se sustituye lo de la ruta si el parte lo hace más necesario.
    if (ya && k !== "agua" && ORDEN.indexOf(p.prioridad) >= ORDEN.indexOf(ya.prioridad)) continue;
    todo.set(k, { ...p, porElDia: true });
  }
  return [...todo.values()];
}

export function consejosDelDia(r: DatosConsejo, tiempo: WeatherSummary["resumen"], cielo: string, veredicto: Veredicto): Consejo[] {
  const b = tiempo.banderas, t = tiempo.temperatura;
  const lista: Consejo[] = [];
  if (veredicto === "no_vayas") lista.push({ titulo: "Ese día te quedas", texto: "Te lo digo en serio, sin cachondeo: con esta previsión yo no voy. La montaña no se mueve; cambia de día." });
  if (cielo.includes("tormenta")) lista.push({ titulo: "Tormenta", texto: "Ni crestas, ni cumbres, ni árbol solitario. Si truena estando arriba, se baja. Sin foto." });
  if (cielo.includes("nieve") || cielo.includes("helada")) lista.push({ titulo: "Nieve o hielo", texto: "Sin material y sin saber usarlo, no. Las zapatillas en hielo son patines con cordones." });
  if (b.riesgo_lluvia) lista.push({ titulo: "Va a caer agua", texto: r.zona === "Serra d'Espadà" || r.zona === "Serra Calderona" ? `Probabilidad del ${n(tiempo.lluvia.prob_max_pct)} %, y el rodeno mojado es pista de patinaje. Bajadas con calma y chubasquero a mano.`
    : r.zona === "Chulilla y Los Serranos" ? `Probabilidad del ${n(tiempo.lluvia.prob_max_pct)} %. Con lluvia, barrancos y orillas ni pisarlos.`
    : `Probabilidad del ${n(tiempo.lluvia.prob_max_pct)} %. La piedra mojada no avisa, y el que sale «porque luego escampa» vuelve hecho una sopa.` });
  if (b.calor) lista.push({ titulo: "Calorazo", texto: `Sensación de hasta ${n(Math.round(t.sensacion_max_c))} °C. Sal al amanecer, para en las sombras y bebe antes de tener sed. A mediodía solo andan las chicharras y mi vecino.` });
  const frioArriba = t.cumbre_min_estimada_c !== null && t.cumbre_min_estimada_c <= 5;
  if (b.frio || frioArriba) lista.push({ titulo: "Rasca", texto: frioArriba ? `Arriba puede bajar a ${n(Math.round(t.cumbre_min_estimada_c!))} °C. Capas, gorro y guantes, y el almuerzo al resguardo.` : "Hace frío de verdad. Capas, y no te abrigues tanto para subir que luego sudas y te quedas tieso." });
  if (b.viento_fuerte) lista.push({ titulo: "Aire", texto: `Rachas de ${n(Math.round(tiempo.viento.rachas_max_kmh))} km/h. En los cortados y las crestas, a dos pasos del borde. Que la gorra vuele, pero tú no.` });
  if (b.poca_luz) lista.push({ titulo: "Vas justo de luz", texto: tiempo.luz.empieza_antes_de_amanecer && tiempo.luz.margen_atardecer_min >= 60 ? "Sales antes de que amanezca: frontal puesto y despacio los primeros tramos." : `El sol se pone a las ${tiempo.luz.atardecer.slice(-5)}. Sal antes o acorta, que de noche todos los caminos son iguales.` });
  if (!lista.length) lista.push({ titulo: "Día de los buenos", texto: `De ${n(Math.round(t.min_c))} a ${n(Math.round(t.max_c))} °C y sin sustos a la vista. Un día así no se desperdicia en el centro comercial. Aun así, mira el parte la noche antes, que cambia.` });
  return lista;
}
