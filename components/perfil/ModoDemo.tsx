"use client";

import Link from "next/link";
import { useState } from "react";
import { CLAVE_DEMOS_ACTIVAS, reiniciarDemos } from "@/lib/demo/estado";
import { useLocal } from "@/lib/local";
import { Pantalla } from "../ui/Pantalla";
import { Interruptor } from "./Campos";

const DEMOS = [
  ["/perfil#actividad", "Estadísticas", "Historial y gráficos con quince salidas inventadas."],
  ["/actividad", "Seguimiento", "Cronómetro y métricas con una posición simulada."],
  ["/actividad/navegar", "Navegación", "Guiado simulado sobre un recorrido real. No sirve para orientarse."],
  ["/actividad/descargas", "Sin conexión", "Descargas simuladas: nada queda disponible offline."],
  ["/comunidad", "Comunidad", "Publicaciones de personas inventadas."],
  ["/mensajes", "Mensajes", "Conversaciones locales: no se envía nada a nadie."],
  ["/logros", "Logros", "Niveles e insignias calculados sobre la actividad de ejemplo."],
] as const;

export function ModoDemo() {
  const [activas, fijar] = useLocal(CLAVE_DEMOS_ACTIVAS, true);
  const [aviso, setAviso] = useState("");
  return <Pantalla area="mipeak" titulo="Modo demostración" ancho="max-w-3xl"
    entradilla="Así se verá lo que aún no está construido. Las rutas son reales; las personas, actividades y mensajes, inventados.">
    <div className="ticket space-y-4 p-5">
      <Interruptor titulo="Enseñar las demostraciones" detalle="Si las apagas, esas pantallas avisan de que aún no funcionan." activo={activas} cambiar={fijar} />
      <button type="button" className="btn btn-outline" onClick={async () => {
        try {
          await reiniciarDemos();
          setAviso("Demos como el primer día.");
        } catch {
          setAviso("No se pudieron borrar los archivos de las demos en este navegador.");
        }
      }}>Reiniciar las demos</button>
      <p role="status">{aviso}</p>
    </div>
    <ul className="space-y-3">
      {DEMOS.map(([href, titulo, texto]) => <li key={href} className="ticket flex flex-wrap items-center gap-3 p-4">
        <span className="min-w-0 flex-1"><span className="block font-bold">{titulo}</span><span className="text-sm text-ink-soft">{texto}</span></span>
        <Link href={href} className="chip">Abrir</Link>
      </li>)}
    </ul>
    <p className="text-sm text-ink-soft">Es real: asesor, rutas, mapas, fichas, favoritas, planificador, GPX, cuentas, viajes, preferencias y el seguimiento con GPS de cada ficha.</p>
  </Pantalla>;
}
