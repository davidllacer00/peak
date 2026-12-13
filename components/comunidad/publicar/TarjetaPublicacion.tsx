import Link from "next/link";
import { Icono } from "@/components/iconos";
import { Avatar } from "@/components/ui/Avatar";
import { resumenRecorrido, VALORACIONES } from "@/lib/demo/publicar";
import { fechaCorta, type Publicacion } from "@/lib/demo/social";
import { ArchivoMedio } from "./Medios";

export function CabeceraPublicacion({ publicacion, id, nombre = "Tú", color, accion, vista }: {
  publicacion: Publicacion; id?: string; nombre?: string; color?: string; accion?: React.ReactNode; vista?: boolean;
}) {
  const Titulo = vista ? "h3" : "h2";
  return <header className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      <Avatar nombre={nombre} color={color} />
      <div className="min-w-0">
        <Titulo id={id} className="text-lg">{nombre}</Titulo>
        <p className="text-sm text-ink-soft">
          {publicacion.autor ? "Perfil de ejemplo · " : "Publicación local · "}
          <time dateTime={publicacion.fecha}>{fechaCorta(publicacion.fecha)}</time>
          {!publicacion.autor && publicacion.visibilidad && <> · {publicacion.visibilidad}</>}
        </p>
      </div>
    </div>
    {accion}
  </header>;
}

export function ContenidoPublicacion({ publicacion }: { publicacion: Publicacion }) {
  const { titulo, texto, recorrido, medios, valoracion, dificultad } = publicacion;
  const [portada, ...resto] = medios ?? [];
  return <>
    {titulo && <h3 className="text-xl wrap-anywhere">{titulo}</h3>}
    {portada && <ArchivoMedio medio={portada} grande />}
    {!!resto.length && <ul className="grid gap-3 sm:grid-cols-2" aria-label="Más fotos y vídeos">
      {resto.map((medio) => <li key={medio.id} className="min-w-0"><ArchivoMedio medio={medio} /></li>)}
    </ul>}
    {recorrido && <p className="text-sm text-ink-soft wrap-anywhere">{resumenRecorrido(recorrido)}</p>}
    {(valoracion || dificultad) && <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold">
      {valoracion && <span className="inline-flex items-center gap-1"><Icono nombre="estrella" lleno />
        {valoracion}/5 · {VALORACIONES[valoracion - 1]}</span>}
      {dificultad && <span>Dificultad percibida: {dificultad}</span>}
    </p>}
    <p className="whitespace-pre-wrap wrap-anywhere">{texto}</p>
    {recorrido?.catalogoId && <Link href={`/rutas/${encodeURIComponent(recorrido.catalogoId)}`}
      prefetch={false} className="chip min-h-11 gap-2"><Icono nombre="rutas" /> Ver ficha de la ruta</Link>}
  </>;
}
