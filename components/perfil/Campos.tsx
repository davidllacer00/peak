"use client";

/** Campos de preferencias, compartidos por la bienvenida y el perfil. Cada cambio se guarda al momento. */
import { AVATARES, EXPERIENCIAS, FORMAS, OBJETIVOS, RITMOS, TIPOS, usePreferencias, type Preferencias } from "@/lib/preferencias";
import { ZONAS } from "@/lib/peak/entender";
import { Avatar } from "../ui/Avatar";
import { field } from "../AuthForm";

type Props = { valor: Preferencias; guardar: (cambios: Partial<Preferencias>) => void };

export function Elegir<T extends string>({ titulo, opciones, actual, elegir }: {
  titulo: string; opciones: readonly (readonly [T, string, string?])[]; actual: string; elegir: (v: T | "") => void;
}) {
  return <fieldset>
    <legend className="mb-2 font-bold">{titulo}</legend>
    <div className="flex flex-wrap gap-2">
      {opciones.map(([v, texto, detalle]) => <button key={v} type="button" className="chip" aria-pressed={actual === v} onClick={() => elegir(actual === v ? "" : v)}>
        <span className="text-left">{texto}{detalle && <span className="block text-xs font-medium opacity-80">{detalle}</span>}</span>
      </button>)}
    </div>
  </fieldset>;
}

function Varios({ titulo, opciones, actuales, cambiar }: { titulo: string; opciones: readonly string[]; actuales: string[]; cambiar: (v: string[]) => void }) {
  return <fieldset>
    <legend className="mb-2 font-bold">{titulo}</legend>
    <div className="flex flex-wrap gap-2">
      {opciones.map((o) => <button key={o} type="button" className="chip" aria-pressed={actuales.includes(o)}
        onClick={() => cambiar(actuales.includes(o) ? actuales.filter((x) => x !== o) : [...actuales, o])}>{o}</button>)}
    </div>
  </fieldset>;
}

export function Presentacion({ valor, guardar }: Props) {
  return <div className="space-y-4">
    <div className="flex items-center gap-4">
      <Avatar nombre={valor.nombre || "PEAK"} color={AVATARES[valor.avatar] ?? AVATARES[0]} className="size-16 text-xl" />
      <label className="min-w-0 flex-1 font-bold">¿Cómo te llamo?
        <input className={field} value={valor.nombre} maxLength={40} autoComplete="nickname" placeholder="Tu nombre o mote" onChange={(e) => guardar({ nombre: e.target.value })} />
      </label>
    </div>
    <fieldset>
      <legend className="mb-2 font-bold">Color de tu avatar</legend>
      <div className="flex gap-2">
        {AVATARES.map((color, i) => <button key={color} type="button" aria-label={`Color ${i + 1}`} aria-pressed={valor.avatar === i} onClick={() => guardar({ avatar: i })}
          className="size-11 cursor-pointer rounded-full border-4 border-white shadow-card aria-pressed:outline-3 aria-pressed:outline-accent" style={{ background: color }} />)}
      </div>
    </fieldset>
  </div>;
}

export function Monte({ valor, guardar }: Props) {
  return <div className="space-y-5">
    <Elegir titulo="Experiencia" opciones={EXPERIENCIAS} actual={valor.experiencia} elegir={(experiencia) => guardar({ experiencia })} />
    <Elegir titulo="¿Cómo te ves de forma?" opciones={FORMAS} actual={valor.forma} elegir={(forma) => guardar({ forma })} />
    <Elegir titulo="Ritmo preferido (distancia y desnivel)" opciones={RITMOS} actual={valor.nivel} elegir={(nivel) => guardar({ nivel })} />
    <Elegir titulo="¿Cómo sueles llegar?" opciones={[["coche", "En coche"], ["transporte_publico", "En transporte público"]]} actual={valor.transporte} elegir={(transporte) => guardar({ transporte })} />
  </div>;
}

export function Gustos({ valor, guardar }: Props) {
  return <div className="space-y-5">
    <Varios titulo="Zonas que te tiran" opciones={ZONAS.map((z) => z.zona)} actuales={valor.zonas} cambiar={(zonas) => guardar({ zonas })} />
    <Varios titulo="Tipos de ruta" opciones={TIPOS} actuales={valor.tipos} cambiar={(tipos) => guardar({ tipos })} />
    <Varios titulo="¿Para qué sales al monte?" opciones={OBJETIVOS} actuales={valor.objetivos} cambiar={(objetivos) => guardar({ objetivos })} />
  </div>;
}

export function Asistente({ valor, guardar }: Props) {
  return <Interruptor titulo="Comentarios de cuñado" detalle="El Tío Pepe suelta su gracia al oír cada respuesta escrita." activo={valor.comentarios} cambiar={(comentarios) => guardar({ comentarios })} />;
}

export function Interruptor({ titulo, detalle, activo, cambiar }: { titulo: string; detalle: string; activo: boolean; cambiar: (v: boolean) => void }) {
  return <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
    <span><span className="font-bold">{titulo}</span><span className="block text-sm text-ink-soft">{detalle}</span></span>
    <input type="checkbox" role="switch" className="interruptor" checked={activo} onChange={(e) => cambiar(e.target.checked)} />
  </label>;
}

export function useCampos() {
  const { preferencias, guardar, listo } = usePreferencias();
  return { valor: preferencias, guardar, listo };
}
