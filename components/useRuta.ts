"use client";

import { useEffect, useState } from "react";
import { getRoute } from "@/lib/peak/api";
import type { RutaMedida } from "@/lib/asesor";
import type { RouteDetail } from "@/lib/peak/types";

export function useRuta(id: string) {
  const [ruta, setRuta] = useState<RouteDetail>();
  const [medida, setMedida] = useState<RutaMedida | null>();
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void getRoute(id, signal).then(setRuta).catch(() => { if (!signal.aborted) setError(true); });
    void fetch(`/api/medidas?id=${encodeURIComponent(id)}`, { signal }).then(async (res) => {
      const datos = res.ok ? await res.json() as RutaMedida : null;
      if (!signal.aborted) setMedida(datos);
    }).catch(() => { if (!signal.aborted) setMedida(null); });
    return () => controller.abort();
  }, [id, intento]);

  return { ruta, medida: medida ?? undefined, cargandoMedida: medida === undefined, error, reintentar: () => { setError(false); setMedida(undefined); setIntento((i) => i + 1); } };
}
