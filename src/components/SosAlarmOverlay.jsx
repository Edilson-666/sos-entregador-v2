import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { playSosAlarm, stopSosAlarm } from "@/lib/sosAlarm";
import { AlertTriangle } from "lucide-react";

export default function SosAlarmOverlay({ notification, onDismiss }) {
  const navigate = useNavigate();
  useEffect(() => {
    playSosAlarm();
    return () => stopSosAlarm();
  }, []);

  const open = () => {
    stopSosAlarm();
    onDismiss();
    if (notification?.emergency_id) navigate(`/emergencia/${notification.emergency_id}/responder`);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-red-950/95 backdrop-blur flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center mb-5 animate-pulse">
        <AlertTriangle className="w-10 h-10 text-white" />
      </div>
      <p className="text-3xl font-black text-white tracking-tight">🚨 SOS</p>
      <p className="text-lg font-bold text-white mt-1">ENTREGADOR PRECISA DE AJUDA</p>
      <p className="text-sm text-white/80 mt-3 max-w-xs">Existe uma emergência de um entregador próximo de você. Responda rapidamente.</p>
      <div className="flex flex-col gap-3 mt-8 w-full max-w-xs">
        <button onClick={open} className="w-full h-14 rounded-2xl bg-white text-red-700 font-black text-lg active:scale-95 transition">VER EMERGÊNCIA</button>
        <button onClick={() => { stopSosAlarm(); onDismiss(); }} className="w-full h-12 rounded-2xl border-2 border-white/30 text-white font-medium">Ignorar</button>
      </div>
    </div>
  );
}