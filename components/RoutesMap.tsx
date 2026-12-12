"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap, useMapEvents, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { RouteDetail } from "@/lib/peak/types";

function FitTrack({ track, ademas }: { track: [number, number][][]; ademas?: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    const puntos = ademas ? [...track.flat(), ademas] : track.flat();
    if (puntos.length) map.fitBounds(puntos, { padding: [30, 30], maxZoom: 15, animate: false });
  }, [map, track, ademas]);
  return null;
}

/** Lleva el mapa a tu posición cada vez que la pides. */
function Centrar({ en }: { en: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.setView(en, 15, { animate: false }); }, [map, en]);
  return null;
}

function Pulsar({ alPulsar }: { alPulsar: (p: [number, number]) => void }) {
  const map = useMapEvents({
    click: (e) => alPulsar([e.latlng.lat, e.latlng.lng]),
    keydown: (e) => {
      if (e.originalEvent.key === "Enter" && e.originalEvent.target === map.getContainer()) alPulsar([map.getCenter().lat, map.getCenter().lng]);
    },
  });
  return null;
}

export default function RoutesMap({ route, posicion, etiquetaPosicion = "Tu posición", marcas, puntos, alElegir, alPulsar, encuadrarPosicion, pantalla, yo }: {
  route: RouteDetail | null;
  posicion?: [number, number];
  etiquetaPosicion?: string;
  /** Puntos sueltos que marca la persona, numerados y sin unir. */
  marcas?: [number, number][];
  /** Salidas de otras rutas, para elegirlas desde el mapa. */
  puntos?: { id: string; nombre: string; posicion: [number, number] }[];
  alElegir?: (id: string) => void;
  alPulsar?: (p: [number, number]) => void;
  /** Encuadra también tu posición. No sirve para posiciones que se mueven. */
  encuadrarPosicion?: boolean;
  /** Mapa que ocupa la pantalla: el zoom va arriba a la derecha y responde a la rueda. */
  pantalla?: boolean;
  /** Tu posición real, pedida a propósito: el mapa se centra en ella. */
  yo?: [number, number];
}) {
  const start = route?.track[0]?.[0];
  return (
    <MapContainer center={[39.5, -0.5]} zoom={8} scrollWheelZoom={Boolean(pantalla)} zoomControl={!pantalla} className="h-full w-full">
      {pantalla && <ZoomControl position="topright" />}
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>' />
      {alPulsar && <Pulsar alPulsar={alPulsar} />}
      {puntos?.map((p) => <CircleMarker key={p.id} center={p.posicion} radius={7} pathOptions={{ color: "#10261e", fillColor: "#ffffff", fillOpacity: 1, weight: 3 }} eventHandlers={{ click: () => alElegir?.(p.id) }}>
        <Tooltip>{p.nombre}</Tooltip>
      </CircleMarker>)}
      {marcas?.map((p, i) => <CircleMarker key={`${p[0]},${p[1]},${i}`} center={p} radius={10} pathOptions={{ color: "#10261e", fillColor: "#d3ccff", fillOpacity: 1, weight: 2 }}>
        <Tooltip permanent direction="top">{i + 1}</Tooltip>
      </CircleMarker>)}
      {route && start && (
        <>
          <Polyline positions={route.track} pathOptions={{ color: "#00754a", weight: 5 }} />
          <CircleMarker center={start} radius={8} pathOptions={{ color: "#1e3932", fillColor: "#cba258", fillOpacity: 1 }}>
            <Tooltip>Inicio</Tooltip>
          </CircleMarker>
        </>
      )}
      {route && start && <FitTrack track={route.track} ademas={encuadrarPosicion ? posicion : undefined} />}
      {posicion && <CircleMarker center={posicion} radius={9} pathOptions={{ color: "#1e3932", fillColor: "#ffffff", fillOpacity: 1, weight: 4 }}>
        <Tooltip>{etiquetaPosicion}</Tooltip>
      </CircleMarker>}
      {yo && <>
        <Centrar en={yo} />
        <CircleMarker center={yo} radius={9} pathOptions={{ color: "#ffffff", fillColor: "#00754a", fillOpacity: 1, weight: 4 }}>
          <Tooltip>Tu posición</Tooltip>
        </CircleMarker>
      </>}
    </MapContainer>
  );
}
