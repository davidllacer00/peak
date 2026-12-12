"use client";

import Link from "next/link";
import { Icono } from "./iconos";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Pieza, Veredicto } from "@/lib/asesor";
import { entender, lugarEn, zonaMasCercana, type Clave, type Plan } from "@/lib/peak/entender";
import { ASESOR_AGENT_ID } from "@/lib/peak/site";
import type { RouteDetail } from "@/lib/peak/types";
import type { WeatherSummary } from "@/lib/weather-summary";
import { LogoMark } from "./Logo";
import { AVATARES, usePreferencias } from "@/lib/preferencias";
import { Avatar } from "./ui/Avatar";

const RoutesMap = dynamic(() => import("./RoutesMap"), { ssr: false });

interface Propuesta {
  ruta: RouteDetail;
  medidas: { km: number; desnivelM: number; duracionMin: number; circular: boolean };
  veredicto: Veredicto;
  motivos: string[];
  porQue: string[];
  tiempo: WeatherSummary["resumen"];
  fin: string;
  equipo: Pieza[];
}
type Respuesta = { aviso: string; recomendada: Propuesta; alternativas: Propuesta[] };

const SALUDO = "¡Buenas! Soy el Tío Pepe. Cuéntame qué te apetece: ¿por dónde quieres andar? Puedes decirme una sierra, un pueblo o que te da igual.";

const SUGERENCIAS = ["Algo tranquilo mañana", "Algo fuerte por el Penyagolosa", "La Calderona en bus"];

const PREGUNTAS: { clave: Clave; texto: string; ejemplo: string }[] = [
  { clave: "zona", texto: "¿Por dónde quieres andar? Una sierra, un pueblo o que te da igual.", ejemplo: "Por la Calderona, cerca de Xàtiva, me da igual…" },
  { clave: "fecha", texto: "¿Qué día quieres ir?", ejemplo: "Mañana, el sábado, el 20…" },
  { clave: "hora", texto: "¿A qué hora quieres empezar a andar?", ejemplo: "A las 9, temprano, después de comer…" },
  { clave: "nivel", texto: "¿Cómo vas de piernas?", ejemplo: "Tranquilo, normal, fuerte, unos 12 km…" },
  { clave: "transporte", texto: "Y para llegar, ¿vas en coche o en transporte público?", ejemplo: "En coche, en bus…" },
];

/** Lo que suelta el Tío Pepe al oír cada respuesta. */
const PULLA: Record<Clave, (valor: string) => string> = {
  zona: (v) => (v ? "Buen sitio. Yo eso me lo subía en chanclas en el 92." : "¿Te da igual? Pues déjame a mí, que de esto sé más que el del mapa."),
  fecha: () => "Ese día, apuntado. Como llueva, que conste que mi rodilla no ha dicho nada todavía.",
  hora: (v) => (v < "09:00" ? "Madrugando, como Dios manda. No como tu primo." : v >= "12:00" ? "¿A esas horas? Luego no me llores que se hace de noche." : "Buena hora, con su almuerzo en medio, que es lo importante."),
  nivel: (v) => (v === "fuerte" ? "Fuerte, dice. Eso dijo mi cuñado y bajó en mula." : v === "tranquilo" ? "Tranquilito. Así se llega, que las prisas son para el AVE." : "Normal. Que es lo que dice todo el mundo, hasta que ve la cuesta."),
  transporte: (v) => (v === "coche" ? "En coche. Aparca a la sombra y no en mitad del camino, que te conozco." : "En transporte público: mira el horario de vuelta, que el último no espera a nadie."),
};

async function pedirRuta(plan: Plan): Promise<Respuesta> {
  const res = await fetch(`/api/asesor?${new URLSearchParams(plan as Record<string, string>)}`);
  const body = (await res.json()) as Respuesta & { error?: { mensaje?: string } };
  if (!res.ok || !body.recomendada) throw new Error(body.error?.mensaje ?? "No he podido calcularlo. Inténtalo otra vez.");
  return body;
}

/** Lo que el agente de voz recibe para contarlo. */
function resumenHablado({ aviso, recomendada: p, alternativas }: Respuesta): string {
  const lluvia = p.tiempo.lluvia;
  return [
    aviso,
    `Ruta: ${p.ruta.name}, en ${p.ruta.province}. ${p.medidas.km} km ${p.medidas.circular ? "circular" : "ida y vuelta"}, unos ${p.medidas.desnivelM} m de subida, ${horas(p.medidas.duracionMin)} andando, acabaría hacia las ${p.fin}.`,
    `Por qué esta: ${p.porQue.join(" ")}`,
    `Veredicto: ${VEREDICTO[p.veredicto].titulo}. ${p.motivos.join(" ")}`,
    `Tiempo: ${p.tiempo.cielo_dominante}, de ${num(p.tiempo.temperatura.min_c)} a ${num(p.tiempo.temperatura.max_c)} grados, viento ${num(p.tiempo.viento.max_kmh)} km/h con rachas de ${num(p.tiempo.viento.rachas_max_kmh)}, lluvia ${num(lluvia.prob_max_pct)} %.`,
    `Imprescindible: ${p.equipo.filter((e) => e.prioridad === "imprescindible").map((e) => e.nombre).join(", ")}.`,
    alternativas.length ? `Otras opciones: ${alternativas.map((o) => `${o.ruta.name}, ${o.medidas.km} km y ${o.medidas.desnivelM} m de subida (${VEREDICTO[o.veredicto].titulo.toLowerCase()})`).join("; ")}.` : "",
  ].filter(Boolean).join(" ");
}

/** Traduce lo que manda el agente a un plan válido; null si falta algo. */
async function planDeVoz(datos: Record<string, unknown>): Promise<Plan | null> {
  const texto = (k: string) => String(datos[k] ?? "").trim();
  let zona = entender(texto("zona"), "zona", hoy()).zona;
  zona ??= (await zonaDesdePueblo(texto("zona")).catch(() => null))?.zona ?? "";
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(texto("dia")) ? texto("dia") : entender(texto("dia"), "fecha", hoy()).fecha;
  const hora = entender(texto("hora"), "hora", hoy()).hora;
  const nivel = entender(texto("ritmo"), "nivel", hoy()).nivel;
  const transporte = entender(texto("transporte").replace("_", " "), "transporte", hoy()).transporte;
  return fecha && hora && nivel && transporte ? { zona, fecha, hora, nivel, transporte } : null;
}

type Voz = { sendUserMessage: (t: string) => void; endSession: () => Promise<void> };

const hoy = () => new Date().toLocaleDateString("en-CA");
const enLetra = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

/** Busca un pueblo de la Comunitat Valenciana y devuelve la zona con rutas más cercana. */
async function zonaDesdePueblo(texto: string): Promise<{ zona: string; pueblo: string } | null> {
  const nombre = lugarEn(texto);
  if (nombre.length < 3) return null;
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nombre)}&count=10&language=es&countryCode=ES&format=json`);
  if (!res.ok) return null;
  const { results = [] } = (await res.json()) as { results?: { name: string; admin1_id?: number; latitude: number; longitude: number }[] };
  const sitio = results.find((r) => r.admin1_id === 2593113);
  return sitio ? { zona: zonaMasCercana(sitio.latitude, sitio.longitude), pueblo: sitio.name } : null;
}

const VEREDICTO: Record<Veredicto, { titulo: string; clase: string }> = {
  ve: { titulo: "Ve: pinta buen día", clase: "bg-accent text-on-dark" },
  cuidado: { titulo: "Puedes ir, pero con cuidado", clase: "bg-warning text-[#212121]" },
  no_vayas: { titulo: "Yo ese día no iría", clase: "bg-danger text-on-dark" },
};

const horas = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const num = (n: number) => Math.round(n).toLocaleString("es-ES");

export function Advisor() {
  const { preferencias } = usePreferencias();
  const [plan, setPlan] = useState<Plan>({});
  const [chat, setChat] = useState<{ yo: boolean; texto: string }[]>([{ yo: false, texto: SALUDO }]);
  const [borrador, setBorrador] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState<Respuesta | null>(null);
  const [error, setError] = useState("");
  const [elegida, setElegida] = useState(0);
  const [llamada, setLlamada] = useState<"no" | "conectando" | "si">("no");
  const log = useRef<HTMLDivElement>(null);
  const voz = useRef<Voz | null>(null);
  const ficha = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  /** Plegado es una barra; se despliega al usarlo. */
  const [abierto, setAbierto] = useState(false);
  const turno = useRef(0);
  const intentoVoz = useRef(0);

  const pendiente = PREGUNTAS.find((q) => plan[q.clave] === undefined);

  const decir = (yo: boolean, texto: string) => setChat((c) => [...c, { yo, texto }]);

  /** Calcula y pinta la recomendación; solo cuenta la última petición. */
  async function calcular(nuevo: Plan): Promise<Respuesta> {
    const mio = ++turno.current;
    setPlan(nuevo);
    setResultado(null);
    setError("");
    setElegida(0);
    try {
      const body = await pedirRuta(nuevo);
      if (mio === turno.current) setResultado(body);
      return body;
    } catch (e) {
      if (mio === turno.current) setError(e instanceof Error ? e.message : "No he podido calcularlo.");
      throw e;
    }
  }

  async function colgar() {
    intentoVoz.current++;
    const activa = voz.current;
    voz.current = null;
    setLlamada("no");
    await activa?.endSession().catch(() => undefined);
  }

  async function hablar() {
    const mio = ++intentoVoz.current;
    setLlamada("conectando");
    try {
      const micro = await navigator.mediaDevices.getUserMedia({ audio: true });
      micro.getTracks().forEach((t) => t.stop());
    } catch {
      if (mio !== intentoVoz.current) return;
      setLlamada("no");
      decir(false, "No tengo acceso al micrófono (revisa el permiso). Escríbeme y seguimos igual.");
      return;
    }
    try {
      const { Conversation } = await import("@elevenlabs/client");
      const creada = await Conversation.startSession({
        agentId: ASESOR_AGENT_ID,
        clientTools: {
          recomendar_ruta: async (datos: Record<string, unknown>) => {
            const nuevo = await planDeVoz(datos);
            if (!nuevo) return "Falta alguna respuesta o no se entiende. Pregunta otra vez el día, la hora, el ritmo o el transporte.";
            try {
              return resumenHablado(await calcular(nuevo));
            } catch (e) {
              return e instanceof Error ? e.message : "No he podido calcularlo.";
            }
          },
        },
        onMessage: ({ message, source }) => {
          // El agente intercala marcas de entonación, tipo [warmly]: no se enseñan.
          if (mio === intentoVoz.current) decir(source !== "ai", message.replace(/\[[a-z ]{2,30}\]\s*/gi, ""));
        },
        onDisconnect: () => { if (mio === intentoVoz.current) { voz.current = null; setLlamada("no"); } },
      });
      if (mio !== intentoVoz.current) { await creada.endSession(); return; }
      voz.current = creada;
      setLlamada("si");
    } catch {
      if (mio !== intentoVoz.current) return;
      setLlamada("no");
      decir(false, "No he podido conectar la voz. Revisa la cobertura o escríbeme y seguimos igual.");
    }
  }

  useEffect(() => () => { void voz.current?.endSession(); }, []);
  // Quien llega desde «Que me ayude Tío Pepe» (/#asesor) lo encuentra abierto.
  useEffect(() => {
    if (window.location.hash !== "#asesor") return;
    const cuadro = requestAnimationFrame(() => { setAbierto(true); campo.current?.focus({ preventScroll: true }); });
    return () => cancelAnimationFrame(cuadro);
  }, []);
  // La recomendación sale debajo del chat: se lleva la vista hasta ella.
  useEffect(() => {
    if (resultado) ficha.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [resultado]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [chat, abierto]);

  async function enviar(sugerencia?: string) {
    const texto = (sugerencia ?? borrador).trim();
    if (!texto || buscando) return;
    setAbierto(true);
    setBorrador("");
    // Con la llamada abierta, lo escrito va al agente.
    if (voz.current) { decir(true, texto); voz.current.sendUserMessage(texto); return; }
    const clave = pendiente?.clave ?? null;
    const nuevo: Plan = entender(texto, clave, hoy());
    let nota = "";
    // Si no reconozco la zona, pruebo a buscarlo como pueblo.
    if (nuevo.zona === undefined && ((clave === "zona" && !nuevo.fecha && !nuevo.hora && !nuevo.nivel) || /cerca de|alrededor de/i.test(texto))) {
      setBuscando(true);
      const hallado = await zonaDesdePueblo(texto.match(/(?:cerca de|alrededor de)\s+(.+)/i)?.[1] ?? texto).catch(() => null);
      setBuscando(false);
      if (hallado) {
        nuevo.zona = hallado.zona;
        nota = `Cerca de ${hallado.pueblo} lo que mejor tengo es ${hallado.zona}. `;
      }
    }
    const siguientePlan: Plan = { ...plan, ...nuevo };
    // Lo que ya sé por tu perfil no lo vuelvo a preguntar.
    const delPerfil: string[] = [];
    if (siguientePlan.nivel === undefined && preferencias.nivel) { siguientePlan.nivel = preferencias.nivel; delPerfil.push(`ritmo ${preferencias.nivel}`); }
    if (siguientePlan.transporte === undefined && preferencias.transporte) { siguientePlan.transporte = preferencias.transporte; delPerfil.push(preferencias.transporte === "coche" ? "en coche" : "en transporte público"); }
    if (nuevo.zona === "" && preferencias.zonas[0]) { siguientePlan.zona = preferencias.zonas[0]; nota += `Te miro primero en ${preferencias.zonas[0]}, que me dijiste que te tira. `; }
    const contestada = (Object.keys(PULLA) as Clave[]).find((k) => (k === clave ? nuevo[k] !== undefined : false));
    if (contestada && preferencias.comentarios) nota += `${PULLA[contestada](nuevo[contestada]!)} `;
    if (delPerfil.length && Object.keys(nuevo).length) nota += `Cojo de tu perfil: ${delPerfil.join(" y ")}. Si hoy cambia, dímelo. `;
    const siguiente = PREGUNTAS.find((q) => siguientePlan[q.clave] === undefined);
    const entendido = Object.keys(nuevo).length > 0;
    const respuesta = !entendido
      ? (pendiente ? `No te he pillado. ${pendiente.texto} Por ejemplo: ${pendiente.ejemplo}` : "No te he pillado. Dime qué cambiamos: la zona, el día, la hora, el ritmo o el transporte.")
      : nota + (siguiente
        ? siguiente.texto
        : `Vale: ${siguientePlan.zona || "cualquier zona"}, ${enLetra(siguientePlan.fecha!)}, a las ${siguientePlan.hora}, ritmo ${siguientePlan.nivel}, ${siguientePlan.transporte === "coche" ? "en coche" : "en transporte público"}. Dame un momento, que miro las rutas y el tiempo…`);
    setChat((c) => [...c, { yo: true, texto }, { yo: false, texto: respuesta }]);
    if (!entendido) return;
    if (siguiente) setPlan(siguientePlan);
    else await calcular(siguientePlan).catch(() => undefined);
  }

  const empezar = () => { void colgar(); turno.current++; setPlan({}); setResultado(null); setError(""); setElegida(0); setChat([{ yo: false, texto: SALUDO }]); };
  const opciones = resultado ? [resultado.recomendada, ...resultado.alternativas] : [];
  const p = opciones[elegida];
  const calculando = !resultado && !error && !pendiente;

  const nombre = preferencias.nombre.trim();
  const sinEmpezar = chat.length === 1;

  return (
    <section id="asesor" aria-labelledby="asesor-titulo" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl space-y-3 px-4 pt-2 pb-3 sm:pt-8">
        {/* En móvil, fila con tu avatar como en la captura; en escritorio ya está en la barra lateral. */}
        <div className="flex items-center gap-3 md:hidden">
          <Link prefetch={false} href="/perfil" aria-label="Tu perfil"><Avatar nombre={nombre || "PEAK"} color={AVATARES[preferencias.avatar] ?? AVATARES[0]} className="size-11 text-sm" /></Link>
          <p className="mr-auto text-sm leading-tight"><span className="block text-ink-soft">Rutas en</span><strong>Comunitat Valenciana</strong></p>
          <Link prefetch={false} href="/rutas" className="icon-btn" aria-label="Ver el mapa de rutas"><Icono nombre="mapa" /></Link>
        </div>
        <header>
          <h1 id="asesor-titulo" className="text-4xl [overflow-wrap:anywhere] sm:text-5xl">{nombre ? `Hola, ${nombre}` : "Hola"} <span aria-hidden="true">👋</span></h1>
          <p className="mt-1 text-ink-soft sm:text-lg">Hazle caso al Tío Pepe, los montañeros no tienen ni idea</p>
        </header>

        <div className={`ticket ${abierto ? "space-y-4 p-4 sm:p-6" : "space-y-3 p-3 ring-2 ring-accent/40 sm:p-5"}`}>
          {!abierto ? (
            <div className="hidden items-center gap-2 sm:flex">
              <LogoMark className="size-9 shrink-0" />
              <p className="min-w-0"><strong className="text-lg">Tío Pepe</strong> <span className="text-sm text-ink-soft">pregúntame o háblame</span></p>
            </div>
          ) : (
            <div className="relative text-center">
              <button type="button" className="chip absolute top-0 right-0 text-sm" onClick={() => { void colgar(); setAbierto(false); }}>Cerrar</button>
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-on-dark shadow-card" aria-hidden="true"><Icono nombre="destello" /></span>
              <h2 className="mt-3 text-2xl">Tío Pepe <span role="status" className="text-sm font-normal text-ink-soft">{llamada === "si" ? "· te escucho" : llamada === "conectando" ? "· conectando…" : ""}</span></h2>
              <p className="mx-auto max-w-md text-ink-soft">{sinEmpezar ? SALUDO : "Tu asesor. Te pregunto y te digo dónde ir."}</p>
            </div>
          )}
          {abierto && !sinEmpezar && <div ref={log} aria-live="polite" aria-label="Conversación" tabIndex={0} className="max-h-80 space-y-3 overflow-y-auto">
            {chat.map((m, i) => (
              <div key={i} className={m.yo ? "flex justify-end" : "flex items-start gap-2"}>
                {!m.yo && <LogoMark className="size-9 shrink-0" />}
                <p className={`max-w-[85%] [overflow-wrap:anywhere] rounded-2xl px-4 py-2 ${m.yo ? "bg-house text-on-dark" : "bg-mint"}`}>{m.texto}</p>
              </div>
            ))}
          </div>}

          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void enviar(); }}>
            <label htmlFor="respuesta" className="sr-only">Cuéntale a Tío Pepe qué buscas</label>
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-brand"><Icono nombre="destello" /></span>
              <input ref={campo} id="respuesta" value={borrador} onChange={(e) => setBorrador(e.target.value)} onFocus={() => setAbierto(true)} autoComplete="off" enterKeyHint="send"
                placeholder={!abierto && sinEmpezar ? "Pregunta al Tío Pepe" : sinEmpezar ? "Cuéntame qué buscas" : pendiente?.ejemplo ?? "Cambia lo que quieras: «mejor el domingo»"}
                className="field !min-h-14 w-full !pl-12 sm:text-lg" />
            </div>
            {(abierto || borrador.trim()) && <button type="submit" className="btn btn-primary !min-h-14 shrink-0 px-4" disabled={buscando || !borrador.trim()}>Enviar</button>}
            {!abierto && !borrador.trim() && <button type="button" className="orbe grid size-14 shrink-0 cursor-pointer place-items-center rounded-full bg-accent text-on-dark" aria-label="Hablar con Tío Pepe" title="Hablar con Tío Pepe" onClick={() => setAbierto(true)}><Icono nombre="micro" /></button>}
          </form>

          {sinEmpezar && (
            <ul aria-label="Sugerencias" className={abierto ? "flex flex-col items-center gap-2" : "-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:-mx-5 sm:px-5"}>
              {SUGERENCIAS.map((texto) => <li key={texto} className="shrink-0"><button type="button" className="chip py-1 text-sm whitespace-nowrap" onClick={() => void enviar(texto)}>{texto}</button></li>)}
            </ul>
          )}

          {abierto && ASESOR_AGENT_ID && (
            <div className="flex flex-col items-center gap-1">
              {llamada === "no"
                ? <button type="button" className="orbe grid size-16 cursor-pointer place-items-center rounded-full bg-accent text-on-dark" aria-label="Hablar con voz" title="Hablar con voz" onClick={() => void hablar()}><Icono nombre="micro" /></button>
                : <button type="button" className="btn btn-outline" onClick={() => void colgar()}>Colgar</button>}
              <p className="max-w-md text-center text-sm text-ink-soft">Si hablas con voz, lo que digas se envía a ElevenLabs, que lo procesa y puede guardar la conversación. No des datos personales. El micrófono solo se activa al pulsar el botón.</p>
            </div>
          )}

          {abierto && <>
          {calculando && <p role="status" className="rounded-field bg-paper p-3 motion-safe:animate-pulse">Mirando rutas y la previsión de ese día…</p>}

          {error && (
            <div role="alert" className="rounded-field border border-danger bg-danger/5 p-3">
              <p>{error}</p>
              <button type="button" className="btn btn-outline mt-3" onClick={() => void calcular(plan).catch(() => undefined)}>Reintentar</button>
            </div>
          )}

          {p && (
            <div ref={ficha} className="scroll-mt-24">
            <article className="space-y-4 border-t border-line pt-4">
              {resultado?.aviso && <p className="rounded-field bg-gold-wash p-3 font-bold">{resultado.aviso}</p>}
              <p className="font-bold">{elegida === 0 ? "Yo haría esta:" : "Otra opción:"}</p>
              <h3 className="text-2xl">{p.ruta.name}</h3>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn-outline" href={`/rutas/${p.ruta.id}`}>Ver ficha</Link>
                <Link className="btn btn-outline" href={`/planificar?ruta=${p.ruta.id}&fecha=${plan.fecha ?? ""}&hora=${plan.hora ?? ""}`}>Planificar</Link>
                {opciones.length > 1 && <Link className="btn btn-outline" href={`/comparar?ids=${opciones.map((o) => o.ruta.id).join(",")}`}>Comparar las {opciones.length}</Link>}
              </div>
              <p>
                {p.ruta.province} · {p.medidas.km.toLocaleString("es-ES")} km{p.medidas.circular ? " (circular)" : " (ida y vuelta)"} · unos {num(p.medidas.desnivelM)} m de subida · {horas(p.medidas.duracionMin)} andando · acabarías hacia las {p.fin}
              </p>
              <div>
                <h4 className="text-xl">{elegida === 0 ? "Por qué esta" : "Por qué está en la lista"}</h4>
                <ul className="mt-2 list-disc space-y-1 pl-5">{p.porQue.map((m) => <li key={m}>{m}</li>)}</ul>
              </div>
              <p className={`rounded-field border border-ink/20 px-4 py-3 text-xl font-bold ${VEREDICTO[p.veredicto].clase}`}>{VEREDICTO[p.veredicto].titulo}</p>
              {p.motivos.length > 0 && <ul className="list-disc space-y-1 pl-5">{p.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Cielo", p.tiempo.cielo_dominante],
                  ["Temperatura", `${num(p.tiempo.temperatura.min_c)} a ${num(p.tiempo.temperatura.max_c)} °C`],
                  ["Viento", `${num(p.tiempo.viento.max_kmh)} km/h, rachas ${num(p.tiempo.viento.rachas_max_kmh)}`],
                  ["Lluvia", `${num(p.tiempo.lluvia.prob_max_pct)} %, ${p.tiempo.lluvia.mm_total.toLocaleString("es-ES")} mm`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-field bg-paper p-3">
                    <dt className="text-sm text-ink-soft">{k}</dt>
                    <dd className="font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <h4 className="text-xl">Qué llevar</h4>
                <ul className="mt-2 space-y-2">
                  {p.equipo.map((e) => (
                    <li key={e.nombre}><strong>{e.nombre}</strong>{e.prioridad !== "imprescindible" && ` (${e.prioridad})`}: {e.frase}</li>
                  ))}
                </ul>
              </div>
              <div className="isolate h-72 overflow-hidden rounded-field border border-line"><RoutesMap route={p.ruta} /></div>
              <p className="text-sm text-ink-soft">
                Es una ruta de OpenStreetMap que el equipo aún no ha revisado; distancia, subida y tiempos son aproximados. Antes de salir mira los avisos de AEMET y si hay prohibiciones por riesgo de incendio.
              </p>
              {opciones.length > 1 && (
                <div>
                  <h4 className="text-xl">Las otras opciones</h4>
                  <ul className="mt-2 space-y-2">
                    {opciones.map((o, i) => i !== elegida && (
                      <li key={o.ruta.id}>
                        <button type="button" className="w-full rounded-field bg-paper p-3 text-left hover:bg-mint" onClick={() => { setElegida(i); ficha.current?.scrollIntoView({ block: "start" }); }}>
                          <span className="block font-bold [overflow-wrap:anywhere]">{o.ruta.name}</span>
                          <span className="block text-sm text-ink-soft">{o.medidas.km.toLocaleString("es-ES")} km · {num(o.medidas.desnivelM)} m de subida · {VEREDICTO[o.veredicto].titulo}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
            </div>
          )}

          {!sinEmpezar && <button type="button" className="btn btn-outline" onClick={empezar}>Empezar de cero</button>}
          </>}
        </div>
      </div>
    </section>
  );
}
