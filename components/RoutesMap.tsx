"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { RouteDetail } from "@/lib/peak/types";

function FitTrack({ track }: { track: [number, number][][] }) {
  const map = useMap();
  useEffect(() => {
    if (track.length) map.fitBounds(track.flat(), { padding: [30, 30], animate: false });
  }, [map, track]);
  return null;
}

export default function RoutesMap({ route }: { route: RouteDetail | null }) {
  const start = route?.track[0]?.[0];
  return (
    <MapContainer center={[39.5, -0.5]} zoom={8} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>' />
      {route && start && (
        <>
          <Polyline positions={route.track} pathOptions={{ color: "#ad3a22", weight: 5 }} />
          <CircleMarker center={start} radius={8} pathOptions={{ color: "#2b2118", fillColor: "#e9ac32", fillOpacity: 1 }}>
            <Tooltip>Inicio</Tooltip>
          </CircleMarker>
          <FitTrack track={route.track} />
        </>
      )}
    </MapContainer>
  );
}
