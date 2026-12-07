import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { ALERT_TYPES } from "@/components/AlertCard";
import { MapContainer, TileLayer, Circle } from "react-leaflet";
import { Calendar, Clock, MapPin, Crown, Users, ArrowLeft } from "lucide-react";
import { formatDateOnlyBR } from "@/lib/timezone";

export default function RegionalAlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    api.entities.RegionalAlert.get(id).then(setAlert);
  }, [id]);

  if (!alert) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-500 rounded-full animate-spin" /></div>;

  const t = ALERT_TYPES[alert.tipo] || ALERT_TYPES.comunicado;
  const hasMap = alert.center_lat != null && alert.center_lng != null;

  return (
    <div className="space-y-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <div className="rounded-2xl bg-card border border-border p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-muted">{t.emoji}</div>
          <div>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{t.label}</span>
            <h1 className="text-lg font-bold text-foreground mt-1">{alert.titulo}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <Crown className="w-3.5 h-3.5 text-yellow-500" />
          <span>{alert.leader_name || "Líder Estadual"} • {alert.estado}</span>
        </div>

        {alert.descricao && <p className="text-sm text-foreground whitespace-pre-wrap mb-4">{alert.descricao}</p>}

        <div className="space-y-2 text-sm text-muted-foreground">
          {alert.data_evento && <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-muted-foreground" /> {formatDateOnlyBR(alert.data_evento)}</div>}
          {alert.horario && <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-muted-foreground" /> {alert.horario}</div>}
          {alert.local && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" /> {alert.local}</div>}
          {alert.cidade && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" /> {alert.cidade} — {alert.estado}</div>}
          <div className="flex items-center gap-2"><Users className="w-4 h-4 text-muted-foreground" /> ~{alert.destinatarios_estimados || 0} entregadores notificados • raio {alert.raio_km || 10} km</div>
        </div>
      </div>

      {hasMap && (
        <div className="rounded-2xl overflow-hidden border border-border h-64">
          <MapContainer center={[alert.center_lat, alert.center_lng]} zoom={12} style={{ height: "100%", width: "100%" }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Circle center={[alert.center_lat, alert.center_lng]} radius={(alert.raio_km || 10) * 1000} pathOptions={{ color: "#ef4444", fillColor: "#ef4444", fillOpacity: 0.12 }} />
          </MapContainer>
        </div>
      )}
    </div>
  );
}