import React, { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 1) {
      try { map.fitBounds(points, { padding: [40, 40], maxZoom: 16 }); } catch {}
    }
  }, [JSON.stringify(points)]);
  return null;
}

// Mapa amarelo do alerta de proximidade (ponto + raio). Sem endereço residencial.
export default function AlertMap({ center, radiusMeters, myLocation }) {
  const hasCenter = center && center[0] != null;
  const allPoints = [myLocation, center].filter(Boolean);
  return (
    <div className="rounded-2xl overflow-hidden border border-border h-64 w-full">
      <MapContainer
        center={hasCenter ? center : [-15.78, -47.93]}
        zoom={hasCenter ? 16 : 4}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
        <FitBounds points={allPoints} />
        {myLocation && (
          <CircleMarker center={myLocation} radius={8} pathOptions={{ color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.8 }}>
            <Popup>Você está aqui</Popup>
          </CircleMarker>
        )}
        {hasCenter && (
          <>
            <CircleMarker center={center} radius={12} pathOptions={{ color: "#ca8a04", fillColor: "#eab308", fillOpacity: 0.7 }}>
              <Popup>🟡 Alerta</Popup>
            </CircleMarker>
            <Circle center={center} radius={radiusMeters || 500} pathOptions={{ color: "#eab308", fillOpacity: 0.08, weight: 1 }} />
          </>
        )}
      </MapContainer>
    </div>
  );
}