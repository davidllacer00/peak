"use client";

import { useRef, useState } from "react";
import type { Pieza, Veredicto } from "@/lib/asesor";
import { usePreferencias } from "@/lib/preferencias";
import type { WeatherSummary } from "@/lib/weather-summary";

export interface Prevision { veredicto: Veredicto; motivos: string[]; tiempo: WeatherSummary["resumen"]; fin: string; equipo: Pieza[]; /** Ruta sin medir: previsión en la salida, sin contar la subida. */ aproximado?: boolean; }
export const AVISO_APROXIMADO = "Previsión en el inicio del recorrido y para una jornada: esta ruta no la tengo medida, así que arriba puede hacer más frío.";
export const VEREDICTOS: Record<Veredicto, string> = { ve: "Ve: pinta buen día", cuidado: "Puedes ir, pero con cuidado", no_vayas: "Yo ese día no iría" };
/** Hoy (o dentro de `mas` días) como lo quiere un campo de fecha. La previsión llega a 16 días contando hoy. */
export const dia = (mas = 0) => { const d = new Date(); d.setDate(d.getDate() + mas); return d.toLocaleDateString("en-CA"); };

/** El día y la hora elegidos para una ruta, y su previsión. */
export function usePrevision(id: string, fechaInicial = "", horaInicial = "09:00", transporte?: "coche" | "transporte_publico") {
  const { preferencias } = usePreferencias();
  const [fecha, setFechaElegida] = useState(() => fechaInicial || dia());
  const [hora, setHoraElegida] = useState(horaInicial);
  const [resultado, setResultado] = useState<{ consulta: string; datos: Prevision }>();
  const [estado, setEstado] = useState("");
  const turno = useRef(0);
  const modo = transporte || preferencias.transporte || "coche";
  const consulta = new URLSearchParams({ id, fecha: fecha || dia(), hora, transporte: modo }).toString();
  // Un resultado solo se enseña si sigue siendo el de lo que pone el formulario.
  const datos = resultado?.consulta === consulta ? resultado.datos : undefined;

  async function mirar() {
    setEstado("Mirando el tiempo…");
    setResultado(undefined);
    const mio = ++turno.current;
    // Sin cobertura, el navegador solo da mensajes en inglés: se cambian por el nuestro.
    const res = await fetch(`/api/preparar?${consulta}`).catch(() => undefined);
    const body = await res?.json().catch(() => undefined) as (Prevision & { error?: { mensaje?: string } }) | undefined;
    if (mio !== turno.current) return;
    if (!res?.ok || !body?.tiempo) {
      setEstado(body?.error?.mensaje ?? "No he podido mirar el tiempo. Revisa la conexión.");
      return;
    }
    setResultado({ consulta, datos: body });
    setEstado("");
  }

  const setFecha = (f: string) => { setFechaElegida(f); setEstado(""); };
  const setHora = (h: string) => { setHoraElegida(h); setEstado(""); };
  return { fecha, setFecha, hora, setHora, datos, estado, mirar };
}
