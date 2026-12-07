import React from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

// Overlay amarelo de alerta de proximidade (distinto do SOS vermelho).
// Disparado quando chega um novo alerta para o usuário (ProximityAlertRecipient).
export default function AlertAlarmOverlay({ notif, onDismiss }) {
  const navigate = useNavigate();

  const open = () => {
    onDismiss();
    if (notif?.alert_id) navigate(`/alerta-proximidade/${notif.alert_id}`);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-yellow-900/95 backdrop-blur flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 rounded-full bg-yellow-500 flex items-center justify-center mb-5 animate-pulse">
        <AlertTriangle className="w-10 h-10 text-yellow-950" />
      </div>
      <p className="text-3xl font-black text-white tracking-tight">🟡 ALERTA</p>
      <p className="text-lg font-bold text-white mt-1">SOS ENTREGADOR</p>
      <p className="text-sm text-white/80 mt-3 max-w-xs">Um entregador próximo enviou um alerta.</p>
      {notif?.distance != null && (
        <p className="text-sm text-white/90 mt-1">📍 Distância aproximada: {Math.round(notif.distance)} m</p>
      )}
      <div className="flex flex-col gap-3 mt-8 w-full max-w-xs">
        <button onClick={open} className="w-full h-14 rounded-2xl bg-white text-yellow-800 font-black text-lg active:scale-95 transition">VER ALERTA</button>
        <button onClick={onDismiss} className="w-full h-12 rounded-2xl border-2 border-white/30 text-white font-medium">Ignorar</button>
      </div>
    </div>
  );
}