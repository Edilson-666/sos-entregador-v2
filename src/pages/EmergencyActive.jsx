import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import EmergencyMap from "@/components/EmergencyMap";
import StatusBadge from "@/components/StatusBadge";
import { useGeolocation } from "@/hooks/useGeolocation";
import { formatDistance } from "@/lib/geo";
import { reverseGeocode } from "@/lib/geocode";
import { X, CheckCircle, Clock, Users, MessageCircle, MapPin } from "lucide-react";

const EMERGENCY_NUMBERS = [
  { name: "Polícia", number: "190" },
  { name: "SAMU", number: "192" },
  { name: "Bombeiros", number: "193" },
];

export default function EmergencyActive() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [responders, setResponders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [me, setMe] = useState(null);
  const [showCancel, setShowCancel] = useState(false);
  const [showSafe, setShowSafe] = useState(false);
  const [address, setAddress] = useState(null);
  const { coords } = useGeolocation();

  const load = async () => {
    const a = await api.entities.EmergencyAlert.get(id);
    setAlert(a);
    const r = await api.entities.EmergencyResponder.filter({ emergency_id: id });
    setResponders(r);
    const m = await api.entities.Message.filter({ emergency_id: id }, "created_date");
    setMessages(m);
  };

  useEffect(() => {
    api.auth.me().then(setMe).catch(() => {});
    load();
    const unsub = api.entities.EmergencyAlert.subscribe(() => load());
    const unsubR = api.entities.EmergencyResponder.subscribe(() => load());
    const unsubM = api.entities.Message.subscribe(() => load());
    return () => { unsub(); unsubR(); unsubM(); };
  }, [id]);

  // Busca endereço em tempo real quando a ocorrência carrega
  useEffect(() => {
    if (alert?.latitude != null && alert?.longitude != null) {
      reverseGeocode(alert.latitude, alert.longitude).then(setAddress);
    } else {
      setAddress(null);
    }
  }, [alert?.latitude, alert?.longitude]);

  const cancelSOS = async () => {
    await api.entities.EmergencyAlert.update(id, { status: "cancelada", resolved_at: new Date().toISOString() });
    // Notificar respondentes
    await api.entities.Notification.bulkCreate(
      responders.map((r) => ({
        user_id: r.user_id,
        type: "ocorrencia_encerrada",
        title: "Ocorrência encerrada",
        body: "O entregador informou que a situação foi resolvida.",
        emergency_id: id,
        read: false,
      }))
    );
    navigate("/historico");
  };

  const markSafe = async () => {
    await api.entities.EmergencyAlert.update(id, { status: "resolvida", resolved_at: new Date().toISOString() });
    await api.entities.Notification.bulkCreate(
      responders.filter((r) => r.status === "aceitou" || r.status === "a_caminho" || r.status === "chegou").map((r) => ({
        user_id: r.user_id,
        type: "ocorrencia_encerrada",
        title: "Ocorrência resolvida",
        body: "O entregador informou que está seguro. Obrigado pela ajuda!",
        emergency_id: id,
        read: false,
      }))
    );
    navigate(`/avaliar/${id}`);
  };

  if (!alert) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;

  const accepted = responders.filter((r) => r.status === "aceitou" || r.status === "a_caminho" || r.status === "chegou");
  const elapsed = alert.resolved_at ? null : Math.round((Date.now() - new Date(alert.created_date).getTime()) / 1000);
  const isOwner = me?.id === alert.user_id;

  return (
    <div className="space-y-4">
      {/* Banner SOS ativo */}
      <div className="rounded-2xl bg-red-600 text-white p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🆘</span>
            <span className="font-bold text-lg">SOS ATIVO</span>
          </div>
          <StatusBadge status={alert.status} className="bg-white/20 text-white" />
        </div>
        <p className="text-sm text-white/90">Tipo: <strong>{alert.tipo}</strong></p>
        {elapsed != null && (
          <p className="text-sm text-white/90 flex items-center gap-1 mt-1">
            <Clock className="w-3.5 h-3.5" /> Tempo: {Math.floor(elapsed / 60)}min {elapsed % 60}s
          </p>
        )}
        {address && (
          <p className="text-sm text-white/90 flex items-start gap-1 mt-1">
            <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>{address.short_address || address.display_name}{address.cidade ? ` — ${address.cidade}` : ""}</span>
          </p>
        )}
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border p-3 text-center">
          <Users className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
          <p className="text-2xl font-bold">{alert.notificados_count || 0}</p>
          <p className="text-xs text-muted-foreground">Notificados</p>
        </div>
        <div className="rounded-2xl border border-border p-3 text-center">
          <CheckCircle className="w-5 h-5 mx-auto text-green-500 mb-1" />
          <p className="text-2xl font-bold">{accepted.length}</p>
          <p className="text-xs text-muted-foreground">A caminho</p>
        </div>
      </div>

      {/* Mapa */}
      <EmergencyMap
        center={alert.latitude != null ? [alert.latitude, alert.longitude] : null}
        alert={alert}
        responders={accepted.map((r) => ({ ...r, latitude: r.latitude, longitude: r.longitude }))}
        myLocation={coords ? [coords.latitude, coords.longitude] : null}
      />

      {/* Respondentes a caminho */}
      {accepted.length > 0 && (
        <div className="rounded-2xl border border-border p-4">
          <p className="font-medium text-sm mb-3">Entregadores a caminho</p>
          <div className="space-y-2">
            {accepted.map((r) => (
              <div key={r.id} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-green-500/15 flex items-center justify-center text-sm font-bold">
                  {(r.user_name || "?")[0]}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.user_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.status === "chegou" ? "Chegou ao local" : "A caminho"}
                    {r.distance != null && ` • ${formatDistance(r.distance)}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mensagens dos ajudantes — somente leitura para quem pediu ajuda */}
      <div className="rounded-2xl border border-border p-4">
        <div className="flex items-center gap-2 mb-3">
          <MessageCircle className="w-4 h-4" />
          <span className="font-medium text-sm">Mensagens dos ajudantes</span>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {messages.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">As mensagens dos ajudantes aparecerão aqui.</p>}
          {messages.map((m) => (
            <div key={m.id} className="flex justify-start">
              <div className="max-w-[75%] rounded-2xl px-3 py-2 text-sm bg-muted">
                <p className="text-xs font-medium opacity-70 mb-0.5">{m.sender_name}</p>
                {m.message}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Emergências oficiais */}
      <div className="grid grid-cols-3 gap-2">
        {EMERGENCY_NUMBERS.map((e) => (
          <a key={e.number} href={`tel:${e.number}`} className="rounded-xl border border-border p-3 text-center font-bold">
            <p className="text-xs">{e.name}</p>
            <p className="text-lg">{e.number}</p>
          </a>
        ))}
      </div>

      {/* Botões de encerramento (somente dono) */}
      {isOwner && alert.status !== "resolvida" && alert.status !== "cancelada" && (
        <div className="space-y-3 pt-2">
          <button
            onClick={() => setShowSafe(true)}
            className="w-full h-14 rounded-2xl bg-green-600 text-white font-bold text-lg hover:bg-green-700"
          >
            ESTOU SEGURO — ENCERRAR SOS
          </button>
          <button
            onClick={() => setShowCancel(true)}
            className="w-full h-12 rounded-2xl border border-border font-medium hover:bg-muted"
          >
            Cancelar SOS
          </button>
        </div>
      )}

      {/* Modal confirmar seguro */}
      {showSafe && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-card rounded-3xl p-6 max-w-sm w-full text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-3" />
            <p className="text-lg font-semibold mb-1">Você confirma que está seguro?</p>
            <p className="text-sm text-muted-foreground mb-6">A ocorrência será encerrada e os ajudantes serão notificados.</p>
            <div className="space-y-2">
              <button onClick={markSafe} className="w-full h-12 rounded-2xl bg-green-600 text-white font-bold">Sim, estou seguro</button>
              <button onClick={() => setShowSafe(false)} className="w-full h-12 rounded-2xl border border-border">Continuar recebendo ajuda</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cancelar */}
      {showCancel && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-card rounded-3xl p-6 max-w-sm w-full text-center">
            <X className="w-12 h-12 mx-auto text-red-600 mb-3" />
            <p className="text-lg font-semibold mb-1">Tem certeza que deseja encerrar o pedido de ajuda?</p>
            <div className="space-y-2 mt-6">
              <button onClick={cancelSOS} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold">Sim, estou seguro</button>
              <button onClick={() => setShowCancel(false)} className="w-full h-12 rounded-2xl border border-border">Continuar recebendo ajuda</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}