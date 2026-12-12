"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const AgentPanel = dynamic(() => import("../AgentPanel").then((m) => m.AgentPanel), { ssr: false, loading: () => <p>Llamando a Tío Pepe…</p> });

/** Chat con Tío Pepe sobre una ruta. Solo se carga (y solo se envía algo a ElevenLabs) si la persona lo abre. */
export function PreguntarPepe({ preguntas }: { preguntas: string[] }) {
  const [abierto, setAbierto] = useState(false);
  return <section className="space-y-3">
    {!abierto ? <button type="button" className="btn btn-outline" onClick={() => setAbierto(true)}>Preguntar a Tío Pepe sobre esta ruta</button> : <>
      <AgentPanel preguntas={preguntas} />
      <p className="text-sm text-ink-soft">Lo que digas o escribas a Tío Pepe se envía a ElevenLabs. No compartas datos personales.</p>
    </>}
  </section>;
}
