"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { fotosDeZona, type FotoZona } from "@/lib/peak/fotos";
import { Topo } from "./art";

export function useFotos(coordenada?: [number, number]) {
  const [fotos, setFotos] = useState<FotoZona[]>();
  const [error, setError] = useState(false);
  const [lat, lon] = coordenada ?? [];
  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    let vigente = true;
    void fotosDeZona(lat, lon).then((resultado) => { if (vigente) setFotos(resultado); })
      .catch(() => { if (vigente) setError(true); });
    return () => { vigente = false; };
  }, [lat, lon]);
  return { fotos, error };
}

export function FotoConCredito({ foto, portada = false, children }: { foto: FotoZona; portada?: boolean; children?: ReactNode }) {
  const [fallo, setFallo] = useState(false);
  return <figure className="min-w-0">
    <div className={`relative overflow-hidden bg-house text-mint ${portada ? "h-[27rem] sm:h-[34rem]" : "aspect-4/3 rounded-field"}`}>
      {fallo ? <Topo className="size-full opacity-70" /> :
        <Image src={foto.url} alt="Paisaje de la zona" fill unoptimized referrerPolicy="no-referrer"
          loading={portada ? "eager" : "lazy"} className="object-cover" onError={() => setFallo(true)} />}
      {children}
    </div>
    {!fallo && <figcaption className="bg-card px-3 py-2 text-sm [overflow-wrap:anywhere]">
      Foto de la zona, puede no ser del propio sendero. {foto.autor} · {foto.licencia} ·{" "}
      <a className="inline-flex min-h-11 items-center underline" href={foto.archivo}>Ver archivo en Wikimedia Commons</a>
    </figcaption>}
  </figure>;
}
