"use client";

/** Grabar una salida: mapa a pantalla completa y los mandos abajo. La grabación es una demo. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icono, type NombreIcono } from "@/components/iconos";
import { MapaRuta } from "@/components/MapaRuta";
import { DemoMarca, SoloConDemos } from "@/components/ui/DemoMarca";
import { CATALOGO } from "@/lib/catalogo";
import { GRABACIONES_INICIALES } from "@/lib/demo/actividad";
import { HOY_DEMO, RUTAS_DEMO } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { usePreferencias } from "@/lib/preferencias";
import { enUnidades, numero, reloj, ritmo } from "./formato";
import { useRecorrido, useSimulacion } from "./Simulador";

export function Grabar() {
  return <SoloConDemos><Pantalla /></SoloConDemos>;
}

/** Cronómetro corto, «00:00», hasta que pasa de la hora. */
const tiempo = (segundos: number) => reloj(segundos).replace(/^00:/, "");

function Pantalla() {
  // La ruta que has añadido tú; sin ninguna, la demo recorre una de ejemplo.
  const [elegida, setElegida] = useState("");
  const [vuelta, setVuelta] = useState(0);
  return <Sesion key={`${elegida}-${vuelta}`} elegida={elegida} elegir={setElegida} otra={() => setVuelta((v) => v + 1)} />;
}

function Sesion({ elegida, elegir, otra }: { elegida: string; elegir: (id: string) => void; otra: () => void }) {
  const router = useRouter();
  const añadida = CATALOGO.find((r) => r.id === elegida);
  const ejemplo = añadida ?? RUTAS_DEMO[0]!;
  const { carga, recorrido, reintentar } = useRecorrido(ejemplo);
  const listo = carga && carga !== "error" && recorrido?.metros ? { carga, recorrido } : undefined;
  const fallo = carga === "error" || Boolean(carga && !recorrido?.metros);
  const [yo, setYo] = useState<[number, number]>();
  const [aviso, setAviso] = useState("");
  const [eligiendo, setEligiendo] = useState(false);

  function centrar() {
    if (!navigator.geolocation) { setAviso("Este navegador no sabe dónde estás."); return; }
    setAviso("Buscando dónde estás…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setYo([p.coords.latitude, p.coords.longitude]); setAviso("Tu posición no se guarda; para pintar el mapa se piden a OpenStreetMap las imágenes de esa zona."); },
      () => setAviso("No he podido saber dónde estás. Revisa el permiso de ubicación."),
      { timeout: 10_000, maximumAge: 30_000 },
    );
  }

  const atras = () => window.history.length > 1 ? router.back() : router.push("/");

  const marco = (mapa: ReactNode, mandos: ReactNode) =>
    // En el móvil tapa todo menos la barra de abajo; en escritorio, mapa a un lado y mandos al otro.
    <section aria-label="Grabar una salida" className="flex flex-col bg-paper-2 max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] max-md:z-[1150] md:h-[calc(100dvh-4rem)] md:min-h-[34rem] lg:h-dvh lg:flex-row">
      <h1 className="sr-only">Grabar</h1>
      <div className="relative isolate min-h-0 flex-1">
        {mapa}
        <button type="button" onClick={atras} aria-label="Atrás" className="icon-btn absolute top-3 left-3 z-[1000]"><Icono nombre="volver" /></button>
        <div className="velo absolute top-3 left-1/2 z-[1000] w-max max-w-[calc(100%-8.5rem)] -translate-x-1/2 !rounded-pill px-3 py-1">
          <DemoMarca>Grabación simulada</DemoMarca>
        </div>
        <button type="button" onClick={centrar} aria-label="Centrar en mi posición" className="icon-btn absolute right-3 bottom-6 z-[1000]"><Icono nombre="punto" /></button>
        {aviso && <p role="status" className="velo absolute right-16 bottom-6 left-3 z-[1000] p-3 text-sm">{aviso}</p>}
      </div>
      <div className="relative z-10 flex shrink-0 flex-col justify-end gap-3 p-3 lg:w-[23rem] lg:justify-center lg:overflow-y-auto">{mandos}</div>
    </section>;

  if (!listo) return marco(<MapaRuta route={null} pantalla yo={yo} />, <div className="ticket space-y-3 p-4">
    <p role="status">{fallo ? "No hemos podido cargar el trazado." : "Cargando el recorrido…"}</p>
    {fallo && <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-outline" onClick={reintentar}>Reintentar</button>
      {elegida && <button type="button" className="chip" onClick={() => elegir("")}>Quitar la ruta</button>}
    </div>}
  </div>);

  return <Grabacion {...listo} ejemplo={ejemplo} añadida={Boolean(añadida)} marco={marco} yo={yo} otra={otra}
    eligiendo={eligiendo} setEligiendo={setEligiendo} elegir={elegir} />;
}

function Grabacion({ ejemplo, añadida, carga, recorrido, marco, yo, otra, eligiendo, setEligiendo, elegir }: {
  ejemplo: (typeof RUTAS_DEMO)[number];
  añadida: boolean;
  marco: (mapa: ReactNode, mandos: ReactNode) => ReactNode;
  yo?: [number, number];
  otra: () => void;
  eligiendo: boolean;
  setEligiendo: (v: boolean) => void;
  elegir: (id: string) => void;
} & Pick<Parameters<typeof useSimulacion>[0], "carga" | "recorrido">) {
  const sim = useSimulacion({ ejemplo, carga, recorrido });
  const { fase, segundos, km, subida, altitud, perfil, duracionTotal } = sim;
  const [, guardarGrabaciones] = useDemo("actividades", GRABACIONES_INICIALES);
  const { preferencias: { unidades } } = usePreferencias();
  const [deporte, setDeporte] = useState(false);
  const resumen = useRef<HTMLHeadingElement>(null);
  const iniciada = fase === "activa" || fase === "pausa";
  const cerrada = fase === "finalizada" || fase === "guardada";

  useEffect(() => { if (cerrada) resumen.current?.focus(); }, [cerrada]);

  function guardar() {
    const actividad = { id: `sim-${crypto.randomUUID()}`, fecha: HOY_DEMO, ruta: ejemplo, km, desnivelM: Math.round(subida), minutos: segundos / 60 };
    guardarGrabaciones((actual) => [actividad, ...actual]);
    sim.guardada();
  }

  const recorridos = enUnidades(km, unidades).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const velocidad = fase === "activa" ? numero(enUnidades(recorrido.km * 3600 / duracionTotal, unidades), 1) : "0";
  // Sin ruta añadida, antes de empezar el mapa está limpio.
  const enMapa = añadida || fase !== "lista";

  return marco(
    <MapaRuta route={enMapa ? carga.ruta : null} posicion={fase === "lista" ? undefined : sim.posicion} etiquetaPosicion="Posición simulada" pantalla yo={yo} />,
    <>
      <div className="rounded-card bg-house p-4 text-center text-on-dark shadow-float">
        <h2 ref={resumen} tabIndex={-1} className="text-base text-on-dark">
          {fase === "guardada" ? "Salida guardada en la demo" : fase === "finalizada" ? "Resumen de la grabación" : fase === "pausa" ? "En pausa" : "Senderismo"}
        </h2>
        <dl className="mt-2 grid grid-cols-[1fr_1.4fr_1fr] items-end gap-2">
          <Cifra titulo="Tiempo" valor={tiempo(segundos)} />
          <Cifra titulo={`Distancia (${unidades})`} valor={recorridos} grande />
          <Cifra titulo="Subida (m)" valor={numero(subida)} />
        </dl>
        {fase !== "lista" && <p className="mt-3 text-sm tabular-nums">
          {cerrada ? "" : `${velocidad} ${unidades}/h · `}{ritmo(km, segundos / 60, unidades)} de media{cerrada ? "" : ` · ${altitud} de altitud`}
        </p>}
        <p className="mt-2 text-xs opacity-80">
          {fase === "lista" ? `Al empezar se simula el recorrido de ${ejemplo.nombre}.` : `Simulando ${ejemplo.nombre}. 1 segundo son 2 minutos.`}
          {!perfil && " La subida es estimada."}
        </p>
      </div>

      <div className="ticket p-3">
        {cerrada ? <div className="flex flex-wrap justify-center gap-2">
          {fase === "guardada" ? <>
            <p role="status" className="w-full text-center text-sm">Guardada en la demo. No cuenta en tus cifras: es una simulación.</p>
            <Link href="/perfil" prefetch={false} className="btn btn-primary">Ir a mi perfil</Link>
            <button type="button" className="btn btn-outline" onClick={otra}>Nueva grabación</button>
          </> : <>
            <button type="button" className="btn btn-primary" onClick={guardar}>Guardar en la demo</button>
            <button type="button" className="btn btn-outline" onClick={otra}>Descartar</button>
          </>}
        </div> : <div className="grid grid-cols-3 items-center justify-items-center gap-2">
          <Redondo texto="Senderismo" icono="actividad" onClick={() => setDeporte(!deporte)} marcado />
          <div className="flex flex-col items-center gap-1">
            <button type="button" onClick={fase === "activa" ? sim.pausar : sim.avanzar} aria-label={fase === "activa" ? "Pausar" : fase === "pausa" ? "Reanudar" : "Empezar"}
              className="grid size-20 cursor-pointer place-items-center rounded-full bg-accent text-on-dark shadow-float [&>svg]:size-9">
              <Icono nombre={fase === "activa" ? "pausa" : "play"} lleno={fase !== "activa"} />
            </button>
            <span aria-hidden="true" className="text-sm font-bold text-accent">{fase === "activa" ? "Pausar" : fase === "pausa" ? "Reanudar" : "Empezar"}</span>
          </div>
          {iniciada ? <Redondo texto="Terminar" icono="parar" onClick={sim.finalizar} />
            : <Redondo texto={añadida ? "Cambiar ruta" : "Añadir ruta"} icono="rutas" onClick={() => setEligiendo(!eligiendo)} abierto={eligiendo} />}
        </div>}
        {deporte && !cerrada && <p role="status" className="mt-2 text-center text-sm text-ink-soft">De momento PEAK solo graba senderismo.</p>}

        {eligiendo && !iniciada && !cerrada && <div className="mt-3 space-y-2 border-t border-line pt-3">
          <label className="block text-sm font-bold">Ruta que quieres ver en el mapa
            <select className="field mt-1 block w-full" value={añadida ? ejemplo.id : ""} onChange={(e) => elegir(e.target.value)}>
              <option value="">Ninguna</option>
              {[...new Set(CATALOGO.map((r) => r.zona))].map((z) => <optgroup key={z} label={z}>
                {CATALOGO.filter((r) => r.zona === z).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </optgroup>)}
            </select>
          </label>
        </div>}
        {añadida && !cerrada && <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Link prefetch={false} href={`/actividad/navegar?ruta=${ejemplo.id}`} className="chip text-sm">Navegar (demo)</Link>
          <Link prefetch={false} href={`/rutas/${ejemplo.id}/seguir`} className="chip text-sm">Seguir con GPS real</Link>
        </div>}
      </div>
    </>,
  );
}

function Cifra({ titulo, valor, grande }: { titulo: string; valor: string; grande?: boolean }) {
  return <div className="flex min-w-0 flex-col-reverse">
    <dt className="text-xs font-bold opacity-80">{titulo}</dt>
    <dd className={`font-extrabold tracking-tight tabular-nums ${grande ? "text-5xl" : "text-2xl"}`}>{valor}</dd>
  </div>;
}

function Redondo({ texto, icono, onClick, marcado, abierto }: { texto: string; icono: NombreIcono; onClick: () => void; marcado?: boolean; abierto?: boolean }) {
  return <button type="button" onClick={onClick} aria-expanded={abierto} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 text-sm font-bold">
    <span className={`relative grid size-14 place-items-center rounded-full [&>svg]:size-6 ${marcado ? "bg-mint text-accent" : "bg-paper-2"}`}>
      <Icono nombre={icono} />
      {marcado && <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-accent text-on-dark [&>svg]:size-3"><Icono nombre="check" /></span>}
    </span>
    {texto}
  </button>;
}
