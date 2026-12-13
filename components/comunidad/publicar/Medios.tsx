import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/iconos";
import { leerMedio } from "@/lib/demo/medios-publicacion";
import { MAX_MEDIOS, type MedioPublicacion } from "@/lib/demo/publicar";

export function ArchivoMedio({ medio, grande = false }: { medio: MedioPublicacion; grande?: boolean }) {
  const [carga, setCarga] = useState<{ id?: string; url?: string }>({});
  useEffect(() => {
    let activo = true;
    let url: string | undefined;
    leerMedio(medio.id).then((blob) => {
      if (!activo) return;
      if (blob) url = URL.createObjectURL(blob);
      setCarga({ id: medio.id, url });
    }).catch(() => { if (activo) setCarga({ id: medio.id }); });
    return () => {
      activo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [medio.id]);

  if (carga.id !== medio.id) return <p className="p-3 text-sm text-ink-soft">Cargando archivo…</p>;
  if (!carga.url) return <p className="p-3 text-sm text-ink-soft">No se pudo abrir {medio.nombre}.</p>;
  const clase = `block w-full rounded-field bg-house object-contain ${grande ? "max-h-96" : "aspect-video"}`;
  return medio.tipo === "video"
    ? <video className={clase} controls playsInline preload="metadata" src={carga.url} aria-label={medio.nombre} />
    // eslint-disable-next-line @next/next/no-img-element -- El archivo vive en IndexedDB y usa una URL blob local.
    : <img className={clase} src={carga.url} alt={medio.nombre} />;
}

export function EditarMedios({ medios, ocupado, agregar, quitar, mover, continuar }: {
  medios: MedioPublicacion[];
  ocupado: boolean;
  agregar: (archivos: File[]) => void;
  quitar: (id: string) => void;
  mover: (desde: number, hasta: number) => void;
  continuar: () => void;
}) {
  const arrastrado = useRef<string | null>(null);
  return <div className="space-y-4">
    <p className="text-sm text-ink-soft">Opcional. Puedes añadir hasta 10 fotos o vídeos. Cada vídeo puede pesar hasta 50 MB. El primer archivo será la portada.</p>
    <label className="block text-sm font-bold">Añadir fotos o vídeos ({medios.length}/{MAX_MEDIOS})
      <input type="file" multiple accept="image/*,video/*" disabled={ocupado || medios.length >= MAX_MEDIOS}
        className="mt-1 block w-full text-sm file:mr-2 file:min-h-11 file:cursor-pointer file:rounded-pill file:border file:border-line-strong file:bg-card file:px-3 file:font-bold disabled:opacity-50"
        onChange={(e) => {
          const archivos = Array.from(e.currentTarget.files ?? []);
          e.currentTarget.value = "";
          if (archivos.length) agregar(archivos);
        }} />
    </label>
    {ocupado && <p role="status">Actualizando los archivos…</p>}
    {!!medios.length && <ol className="grid gap-4 sm:grid-cols-2">
      {medios.map((medio, i) => <li key={medio.id} draggable={!ocupado}
        className="min-w-0 space-y-1 border-b border-line pb-2"
        onDragStart={(e) => {
          arrastrado.current = medio.id;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", medio.id);
        }}
        onDragEnd={() => { arrastrado.current = null; }}
        onDragOver={(e) => { if (arrastrado.current && !ocupado) e.preventDefault(); }}
        onDrop={(e) => {
          if (!arrastrado.current || ocupado) return;
          e.preventDefault();
          mover(medios.findIndex(({ id }) => id === arrastrado.current), i);
          arrastrado.current = null;
        }}>
        <ArchivoMedio medio={medio} />
        <p className="text-sm wrap-anywhere"><strong>{i === 0 ? "Portada · " : ""}</strong>{medio.nombre}</p>
        <div className="flex flex-wrap gap-1">
          <button type="button" className="icon-btn" disabled={ocupado || i === 0} title="Mover a la izquierda"
            aria-label={`Mover ${medio.nombre} a la izquierda`} onClick={() => mover(i, i - 1)}><Icono nombre="volver" /></button>
          <button type="button" className="icon-btn" disabled={ocupado || i === medios.length - 1} title="Mover a la derecha"
            aria-label={`Mover ${medio.nombre} a la derecha`} onClick={() => mover(i, i + 1)}><Icono nombre="flecha" /></button>
          {i > 0 && <button type="button" className="chip min-h-11" disabled={ocupado}
            aria-label={`Poner ${medio.nombre} de portada`} onClick={() => mover(i, 0)}>Poner de portada</button>}
          <button type="button" className="chip min-h-11" disabled={ocupado} aria-label={`Quitar ${medio.nombre}`}
            onClick={() => quitar(medio.id)}>Quitar</button>
        </div>
      </li>)}
    </ol>}
    <button className="btn btn-primary" type="button" disabled={ocupado} onClick={continuar}>Continuar</button>
  </div>;
}
