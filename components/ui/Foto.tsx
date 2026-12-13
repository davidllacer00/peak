"use client";

/** Foto de montaña de Wikimedia Commons que rellena su caja. Apunta el crédito para el pie de página. */
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { FOTO_DE_ZONA, FOTOS, type NombreFoto } from "@/lib/fotos-fijas";
import type { FotoZona } from "@/lib/peak/fotos";
import { portadaDe } from "@/lib/portadas";
import { Topo } from "../art";
import { useFotos } from "../FotosZona";

const usadas = new Map<string, FotoZona>();
let lista: FotoZona[] = [];
const oyentes = new Set<() => void>();
const NINGUNA: FotoZona[] = [];

function apuntar(foto: FotoZona) {
  if (usadas.has(foto.archivo)) return;
  usadas.set(foto.archivo, foto);
  lista = [...usadas.values()];
  oyentes.forEach((f) => f());
}

/**
 * `ruta` usa la portada propia de esa ruta, si está activada. `nombre` usa una foto fija; `zona` la de esa sierra; si no la hay, `coordenada` busca una cercana.
 * Las miniaturas piden el tamaño pequeño. `credito` lo escribe encima (para las fotos grandes).
 */
export function Foto({ ruta, nombre, zona, coordenada, alt = "", mini = false, credito = false, className = "" }: {
  ruta?: string; nombre?: NombreFoto; zona?: string; coordenada?: [number, number]; alt?: string; mini?: boolean; credito?: boolean; className?: string;
}) {
  const clave = nombre ?? (zona ? FOTO_DE_ZONA[zona] : undefined);
  const fija = clave ? FOTOS[clave] : undefined;
  const [rota, setRota] = useState<string>();
  const propia = portadaDe(ruta, mini);
  // Si la portada propia no carga, se vuelve a la foto con licencia.
  const usarPropia = propia && rota !== propia.url;
  const { fotos } = useFotos(fija || usarPropia ? undefined : coordenada);
  const foto = usarPropia ? propia : fija ?? fotos?.[0];
  useEffect(() => { if (foto) apuntar(foto); }, [foto]);
  const url = mini ? foto?.url.replace("/1280px-", "/330px-") : foto?.url;

  return <span className={`relative block overflow-hidden bg-house text-mint ${className}`}>
    {url && rota !== url ? <Image src={url} alt={alt} fill unoptimized referrerPolicy="no-referrer" className="object-cover" onError={() => setRota(url)} />
      : <Topo className="absolute inset-0 size-full opacity-60" />}
    {credito && foto && rota !== url && <a href={foto.archivo} className="absolute right-2 bottom-2 z-10 max-w-[90%] truncate rounded-pill bg-black/60 px-2 py-1 text-[0.65rem] text-white">{foto.autor} · {foto.licencia}</a>}
  </span>;
}

/** Autor y licencia de todas las fotos que se han enseñado. */
export function CreditosFotos() {
  const creditos = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => lista, () => NINGUNA);
  if (!creditos.length) return null;
  return <details className="mx-auto max-w-6xl px-4 pb-6 text-sm text-ink-soft">
    <summary className="min-h-11 cursor-pointer py-3">Créditos de las fotos</summary>
    <ul className="space-y-1">{creditos.map((f) => <li key={f.archivo} className="[overflow-wrap:anywhere]"><a className="underline" href={f.archivo}>{f.autor} · {f.licencia}</a></li>)}</ul>
  </details>;
}
