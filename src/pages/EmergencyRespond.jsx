import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import EmergencyMap from "@/components/EmergencyMap";
import { useGeolocation } from "@/hooks/useGeolocation";
import { formatDistance } from "@/lib/geo";
import { reverseGeocode, getRoute, formatDuration, formatRouteDistance } from "@/lib/geocode";
import { CheckCircle, MapPin, Navigation, Route, MessageCircle, Send } from "lucide-react";

const QUICK_MESSAGES = ["Estou chegando.", "Estou no local.", "Você está seguro?", "Chamei a polícia."];
import { formatDateTimeBR } from "@/lib/timezone";

export default function EmergencyRespond() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [responder, setResponder] = useState(null);
  const [me, setMe] = useState(null);
  const [address, setAddress] = useState(null);
  const [route, setRoute] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const { coords } = useGeolocation();

  const load = async () => {
    const a = await api.entities.EmergencyAlert.get(id);
    setAlert(a);
    if (me) {
      const rs = await api.entities.EmergencyResponder.filter({ emergency_id: id, user_id: me.id });
      if (rs.length) setResponder(rs[0]);
    }
    const m = await api.entities.Message.filter({ emergency_id: id }, "created_date");
    setMessages(m);
  };

  useEffect(() => {
    api.auth.me().then(setMe).catch(() => {});
  }, []);

  useEffect(() => {
    if (me) load();
  }, [me?.id, id]);

  useEffect(() => {
    const unsub = api.entities.EmergencyAlert.subscribe(() => load());
    const unsubM = api.entities.Message.subscribe(() => load());
    return () => { unsub(); unsubM(); };
  }, [id]);

  // Chat da ocorrência — quem ACEITOU o SOS conversa com o solicitante
  const sendMessage = async (msg) => {
    if (!msg.trim() || !me) return;
    const payload = {
      emergency_id: id,
      sender_id: me.id,
      sender_name: me.nome_preferido || me.nome_completo,
      message: msg,
      is_quick: QUICK_MESSAGES.includes(msg),
    };
    // Otimista: exibe a mensagem imediatamente, antes do create confirmar.
    const tempId = `tmp-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, ...payload, pending: true }]);
    setText("");
    try {
      const created = await api.entities.Message.create(payload);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...created, pending: false } : m)));
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setText(msg);
    }
  };

  // Busca endereço da ocorrência
  useEffect(() => {
    if (alert?.latitude != null && alert?.longitude != null) {
      reverseGeocode(alert.latitude, alert.longitude).then(setAddress);
    }
  }, [alert?.latitude, alert?.longitude]);

  // Calcula rota por estrada até a ocorrência (atualiza conforme o GPS muda)
  useEffect(() => {
    if (coords && alert?.latitude != null) {
      getRoute(coords.latitude, coords.longitude, alert.latitude, alert.longitude).then(setRoute);
    }
  }, [coords?.latitude, coords?.longitude, alert?.latitude, alert?.longitude]);

  const accept = async () => {
    await api.entities.EmergencyResponder.update(responder.id, {
      status: "a_caminho",
      accepted_at: new Date().toISOString(),
    });
    await api.entities.EmergencyAlert.update(id, { status: "ajuda_caminho", aceitaram_count: (alert.aceitaram_count || 0) + 1 });
    await api.entities.Notification.create({
      user_id: alert.user_id,
      type: "aceitou_ajuda",
      title: "Entregador a caminho!",
      body: `${me.nome_preferido || me.nome_completo} aceitou ajudar e está a caminho.`,
      emergency_id: id,
      read: false,
    });
    load();
  };

  const refuse = async () => {
    if (responder) {
      await api.entities.EmergencyResponder.update(responder.id, { status: "recusou" });
    }
    navigate("/");
  };

  const arrive = async () => {
    await api.entities.EmergencyResponder.update(responder.id, {
      status: "chegou",
      arrived_at: new Date().toISOString(),
    });
    await api.entities.EmergencyAlert.update(id, { status: "ajuda_chegou" });
    await api.entities.Notification.create({
      user_id: alert.user_id,
      type: "ajuda_chegou",
      title: "Ajuda chegou!",
      body: `${me.nome_preferido || me.nome_completo} chegou ao local.`,
      emergency_id: id,
      read: false,
    });
    // Incrementa contador de vezes que ajudou
    const current = (me.vezes_ajudou || 0) + 1;
    await api.entities.User.update(me.id, { vezes_ajudou: current });
    load();
  };

  if (!alert) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;

  const isActive = alert.status !== "resolvida" && alert.status !== "cancelada";

  if (!isActive) {
    return (
      <div className="text-center py-16">
        <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-3" />
        <p className="text-lg font-semibold">Ocorrência encerrada</p>
        <p className="text-sm text-muted-foreground mb-4">O entregador informou que a situação foi resolvida.</p>
        <button onClick={() => navigate("/")} className="px-6 py-2 rounded-xl bg-red-600 text-white font-medium">Voltar ao início</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-red-600 text-white p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl">🆘</span>
          <span className="font-bold text-lg">EMERGÊNCIA PRÓXIMA</span>
        </div>
        <p className="text-sm">Tipo: <strong>{alert.tipo}</strong></p>
        {responder?.distance != null && (
          <p className="text-sm flex items-center gap-1 mt-1"><MapPin className="w-3.5 h-3.5" /> Distância reta: {formatDistance(responder.distance)}</p>
        )}
        {route && (
          <p className="text-sm flex items-center gap-1 mt-1"><Route className="w-3.5 h-3.5" /> Rota: {formatRouteDistance(route.distance)} • {formatDuration(route.duration)}</p>
        )}
      </div>

      <EmergencyMap
        center={alert.latitude != null ? [alert.latitude, alert.longitude] : null}
        alert={alert}
        myLocation={coords ? [coords.latitude, coords.longitude] : null}
        routeCoords={route?.coordinates}
        routePoints={coords && alert.latitude != null ? [[coords.latitude, coords.longitude], [alert.latitude, alert.longitude]] : null}
      />

      <div className="rounded-2xl border border-border p-4 text-sm space-y-1">
        <p className="text-muted-foreground mb-1">Informações da ocorrência:</p>
        <p>• Tipo: <strong>{alert.tipo}</strong></p>
        <p>• Horário: {formatDateTimeBR(alert.created_date)}</p>
        {route && (
          <>
            <p>• Distância por estrada: <strong>{formatRouteDistance(route.distance)}</strong></p>
            <p>• Tempo estimado: <strong>{formatDuration(route.duration)}</strong></p>
          </>
        )}
        {address && (
          <p className="flex items-start gap-1">• <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" /> <span>{address.short_address || address.display_name}{address.cidade ? ` — ${address.cidade}` : ""}</span></p>
        )}
      </div>

      {!responder || responder.status === "notificado" ? (
        <div className="space-y-3">
          <button onClick={accept} className="w-full h-14 rounded-2xl bg-green-600 text-white font-bold text-lg hover:bg-green-700">
            POSSO AJUDAR
          </button>
          <button onClick={refuse} className="w-full h-12 rounded-2xl border border-border font-medium hover:bg-muted">
            NÃO POSSO AJUDAR
          </button>
        </div>
      ) : responder.status === "a_caminho" ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-orange-500/10 border border-orange-500/30 p-4 text-center">
            <Navigation className="w-6 h-6 mx-auto text-orange-500 mb-1" />
            <p className="font-medium text-orange-600">Você está a caminho</p>
            {route ? (
              <p className="text-sm text-orange-600/80">{formatRouteDistance(route.distance)} • ~{formatDuration(route.duration)} de distância</p>
            ) : (
              <p className="text-sm text-orange-600/80">Dirija-se ao local com segurança.</p>
            )}
          </div>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${alert.latitude},${alert.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="w-full h-12 rounded-2xl bg-blue-600 text-white font-medium flex items-center justify-center gap-2"
          >
            <Navigation className="w-4 h-4" /> Abrir rota no mapa
          </a>
          <button onClick={arrive} className="w-full h-14 rounded-2xl bg-green-600 text-white font-bold text-lg">
            CHEGUEI AO LOCAL
          </button>
        </div>
      ) : responder.status === "chegou" ? (
        <div className="rounded-2xl bg-green-500/10 border border-green-500/30 p-4 text-center">
          <CheckCircle className="w-8 h-8 mx-auto text-green-500 mb-2" />
          <p className="font-medium text-green-600">Você marcou presença no local</p>
          <p className="text-sm text-green-600/80">Aguarde até que o entregador confirme que está seguro.</p>
        </div>
      ) : null}

      {/* Chat da ocorrência — disponível para quem aceitou ajudar */}
      {responder && responder.status !== "notificado" && responder.status !== "recusou" && (
        <div className="rounded-2xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <MessageCircle className="w-4 h-4" />
            <span className="font-medium text-sm">Chat da ocorrência</span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
            {messages.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Envie uma mensagem para o entregador que pediu ajuda.</p>}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender_id === me?.id ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.sender_id === me?.id ? "bg-red-600 text-white" : "bg-muted"} ${m.pending ? "opacity-60" : ""}`}>
                  {m.sender_id !== me?.id && <p className="text-xs font-medium opacity-70 mb-0.5">{m.sender_name}</p>}
                  {m.message}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mb-2 overflow-x-auto">
            {QUICK_MESSAGES.map((q) => (
              <button key={q} onClick={() => sendMessage(q)} className="flex-shrink-0 text-xs px-3 py-1.5 rounded-full border border-border hover:bg-muted">
                {q}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage(text)}
              placeholder="Mensagem..."
              className="flex-1 h-10 px-3 rounded-xl border border-border bg-background text-sm"
            />
            <button onClick={() => sendMessage(text)} className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <a href="tel:190" className="rounded-xl border border-border p-3 text-center font-bold"><p className="text-xs">Polícia</p><p className="text-lg">190</p></a>
        <a href="tel:192" className="rounded-xl border border-border p-3 text-center font-bold"><p className="text-xs">SAMU</p><p className="text-lg">192</p></a>
        <a href="tel:193" className="rounded-xl border border-border p-3 text-center font-bold"><p className="text-xs">Bombeiros</p><p className="text-lg">193</p></a>
      </div>
    </div>
  );
}