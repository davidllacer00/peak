import { useId, useState, type FormEvent } from "react";
import { Icono } from "@/components/iconos";
import { consejosDe, DIFICULTADES, TIPOS, VALORACIONES, type Borrador, type CamposRuta, type Experiencia } from "@/lib/demo/publicar";

function Campo({ etiqueta, valor, cambiar, tipo = "text", decimal = false, maximo }: {
  etiqueta: string; valor: string; cambiar: (v: string) => void; tipo?: "text" | "date"; decimal?: boolean; maximo?: number;
}) {
  return <label className="block min-w-0 text-sm font-bold">
    {etiqueta}
    <input type={tipo} inputMode={decimal ? "decimal" : undefined} value={valor} maxLength={maximo}
      className="field mt-1 block w-full min-w-0" onChange={(e) => cambiar(e.target.value)} />
  </label>;
}

export function EditarRuta({ ruta, cambiar, continuar }: {
  ruta: CamposRuta; cambiar: (ruta: CamposRuta) => void; continuar: () => void;
}) {
  const campo = (clave: keyof CamposRuta, etiqueta: string, decimal = false) =>
    <Campo etiqueta={etiqueta} valor={ruta[clave] ?? ""} decimal={decimal}
      maximo={decimal ? 30 : 160} cambiar={(v) => cambiar({ ...ruta, [clave]: v })} />;

  return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); continuar(); }}>
    {campo("nombre", "Nombre de la ruta *")}
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-bold">Tipo de recorrido
        <select className="field mt-1 w-full" value={ruta.tipo}
          onChange={(e) => cambiar({ ...ruta, tipo: e.target.value as CamposRuta["tipo"] })}>
          <option value="">Sin indicar</option>
          {TIPOS.map((tipo) => <option key={tipo}>{tipo}</option>)}
        </select>
      </label>
      <Campo etiqueta="Fecha de la salida" tipo="date" valor={ruta.fecha} cambiar={(fecha) => cambiar({ ...ruta, fecha })} />
      {campo("zona", "Zona")}
      {campo("km", "Distancia (km) *", true)}
    </div>
    <fieldset className="grid grid-cols-2 gap-4">
      <legend className="mb-1 text-sm font-bold">Duración</legend>
      {campo("horas", "Horas", true)}
      {campo("minutos", "Minutos", true)}
    </fieldset>
    <div className="grid gap-4 sm:grid-cols-2">
      {campo("subidaM", "Desnivel positivo (m)", true)}
      {campo("altitudM", "Altitud máxima (m)", true)}
    </div>
    <button className="btn btn-primary" type="submit">Continuar</button>
  </form>;
}

export function EditarExperiencia({ borrador, cambiar, continuar }: {
  borrador: Borrador; cambiar: (experiencia: Experiencia) => void; continuar: () => void;
}) {
  const { experiencia, origen } = borrador;
  const [mostrar, setMostrar] = useState(false);
  const id = useId();
  function avanzar(evento: FormEvent) {
    evento.preventDefault();
    continuar();
  }
  return <form className="space-y-4" onSubmit={avanzar}>
    <div>
      <label className="block text-sm font-bold">Título de la publicación *
        <input className="field mt-1 w-full" maxLength={80} aria-describedby={`${id}-titulo`}
          value={experiencia.titulo} onChange={(e) => cambiar({ ...experiencia, titulo: e.target.value })} />
      </label>
      <p className="mt-1 text-right text-xs text-ink-soft" id={`${id}-titulo`}>{experiencia.titulo.length}/80 caracteres</p>
    </div>
    <fieldset>
      <legend className="text-sm font-bold">Valoración *</legend>
      <div className="flex flex-wrap items-center">
        {VALORACIONES.map((palabra, i) => <label key={palabra} className="relative cursor-pointer">
          <input type="radio" name="valoracion" className="peer sr-only" aria-label={`${i + 1} de 5 estrellas: ${palabra}`}
            checked={experiencia.valoracion === i + 1}
            onChange={() => cambiar({ ...experiencia, valoracion: i + 1 })} />
          <span className={`grid size-11 place-items-center rounded-pill peer-focus-visible:outline-2 peer-focus-visible:outline-accent ${i < experiencia.valoracion ? "text-accent" : "text-ink-soft"}`}>
            <Icono nombre="estrella" lleno={i < experiencia.valoracion} />
          </span>
        </label>)}
        <span className="pl-1 text-sm">{VALORACIONES[experiencia.valoracion - 1] ?? "Elige de 1 a 5 estrellas"}</span>
      </div>
    </fieldset>
    <label className="block text-sm font-bold">Dificultad percibida *
      <select className="field mt-1 w-full" value={experiencia.dificultad}
        onChange={(e) => cambiar({ ...experiencia, dificultad: e.target.value as Experiencia["dificultad"] })}>
        <option value="">Elige una dificultad</option>
        {DIFICULTADES.map((dificultad) => <option key={dificultad}>{dificultad}</option>)}
      </select>
    </label>
    <div>
      <label className="block text-sm font-bold">Tu experiencia *
        <textarea className="field mt-1 w-full resize-y rounded-field py-3" rows={5} maxLength={1000}
          aria-describedby={`${id}-texto`} value={experiencia.texto}
          onChange={(e) => cambiar({ ...experiencia, texto: e.target.value })} />
      </label>
      <p className="text-right text-xs text-ink-soft" id={`${id}-texto`}>{experiencia.texto.length}/1000 caracteres</p>
    </div>
    <button className="btn btn-outline gap-2" type="button" aria-expanded={mostrar} aria-controls={`${id}-consejos`}
      onClick={() => setMostrar(!mostrar)}><Icono nombre="destello" /> Consejos del Tío Pepe</button>
    <ul className="list-disc space-y-1 rounded-field bg-mint py-3 pr-4 pl-8 text-sm" id={`${id}-consejos`} hidden={!mostrar}>
      {consejosDe(origen, experiencia.dificultad).map((consejo) => <li key={consejo}>{consejo}</li>)}
    </ul>
    <div><button className="btn btn-primary" type="submit">Continuar</button></div>
  </form>;
}
