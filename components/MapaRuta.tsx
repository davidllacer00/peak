"use client";

import dynamic from "next/dynamic";

export const MapaRuta = dynamic(() => import("./RoutesMap"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center">Desplegando el mapa…</p>,
});
