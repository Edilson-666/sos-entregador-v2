import React, { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { formatDistance } from "@/lib/geo";

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 1) {
      try {
        map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
      } catch {
        // ignora se bounds inválido
      }
    }
  }, [JSON.stringify(points)]);
  return null;
}

export default function EmergencyMap({ center, alert, responders = [], myLocation, routeCoords, routePoints }) {
  const hasCenter = center && center[0] != null;

  // Pontos para ajuste automático do zoom
  const allPoints = [
    myLocation,
    alert && alert.latitude != null ? [alert.latitude, alert.longitude] : null,
    ...(responders || []).filter((r) => r.latitude != null).map((r) => [r.latitude, r.longitude]),
  ].filter(Boolean);

  // Rota real (estrada) com fallback para linha reta
  const route = routeCoords && routeCoords.length > 1
    ? routeCoords
    : routePoints && routePoints.length > 1
      ? routePoints
      : null;

  return (
    <div className="rounded-2xl overflow-hidden border border-border h-64 w-full">
      <MapContainer
        center={hasCenter ? center : [-15.78, -47.93]}
        zoom={hasCenter ? 15 : 4}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer url={TILE_URL} attribution="&copy; OpenStreetMap" />

        <FitBounds points={allPoints} />

        {route && (
          <Polyline
            positions={route}
            pathOptions={{ color: "#2563eb", weight: 5, opacity: 0.8 }}
          />
        )}

        {myLocation && (
          <CircleMarker center={myLocation} radius={8} pathOptions={{ color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.8 }}>
            <Popup>Você está aqui</Popup>
          </CircleMarker>
        )}

        {alert && alert.latitude != null && (
          <>
            <CircleMarker center={[alert.latitude, alert.longitude]} radius={12} pathOptions={{ color: "#dc2626", fillColor: "#dc2626", fillOpacity: 0.7 }}>
              <Popup>🆘 {alert.tipo}</Popup>
            </CircleMarker>
            <Circle center={[alert.latitude, alert.longitude]} radius={500} pathOptions={{ color: "#dc2626", fillOpacity: 0.08, weight: 1 }} />
          </>
        )}

        {responders.map((r) =>
          r.latitude != null ? (
            <CircleMarker
              key={r.user_id || r.id}
              center={[r.latitude, r.longitude]}
              radius={8}
              pathOptions={{ color: "#16a34a", fillColor: "#16a34a", fillOpacity: 0.7 }}
            >
              <Popup>
                {r.user_name || "Entregador"} — {r.status === "chegou" ? "Chegou" : "A caminho"}
                {r.distance != null && ` (${formatDistance(r.distance)})`}
              </Popup>
            </CircleMarker>
          ) : null
        )}
      </MapContainer>
    </div>
  );
}