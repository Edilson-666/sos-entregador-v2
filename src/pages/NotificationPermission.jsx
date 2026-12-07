import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ShieldAlert, Check, X, ArrowLeft, Loader2, BatteryWarning, Settings as SettingsIcon, Lock } from "lucide-react";
import { nativePushSupported, registerNativePush } from "@/lib/nativePush";
import { PushNotifications } from "@capacitor/push-notifications";

export default function NotificationPermission() {
  const navigate = useNavigate();
  const isNative = nativePushSupported();
  const [perm, setPerm] = useState("default");
  const [subscribing, setSubscribing] = useState(false);
  const [subOk, setSubOk] = useState(null);
  const [showDeniedGuide, setShowDeniedGuide] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!isNative) return;
      try {
        const status = await PushNotifications.checkPermissions();
        if (!cancelled) setPerm(status.receive);
      } catch {}
    };
    load();
    return () => { cancelled = true; };
  }, [isNative]);

  const request = async () => {
    setSubscribing(true);
    setSubOk(null);
    try {
      if (!isNative) {
        setSubOk("fail");
        return;
      }
      const res = await registerNativePush();
      try {
        const status = await PushNotifications.checkPermissions();
        setPerm(status.receive);
      } catch {}
      setSubOk(res.ok ? "ok" : "fail");
    } catch {
      setSubOk("fail");
    } finally {
      setSubscribing(false);
    }
  };

  const openSettings = () => setShowDeniedGuide(true);
  const unsupported = !isNative;
  const granted = perm === "granted";
  const denied = perm === "denied";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate("/config")} className="p-2 -ml-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-bold">Ativar alertas de emergência</h1>
      </div>

      <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-5 text-center">
        <ShieldAlert className="w-10 h-10 mx-auto text-red-500 mb-3" />
        <p className="text-lg font-bold">🚨 Ative os alertas de emergência</p>
        <p className="text-sm text-muted-foreground mt-2">Para ajudar outros entregadores, permita que o SOS Entregador envie alertas de emergência. No aplicativo, os alertas usam notificações nativas do Firebase e podem chegar mesmo com o app fechado.</p>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium"><Bell className="w-4 h-4" /> Notificações de emergência</div>
        <p className="text-xs text-muted-foreground">Permite alertas de SOS na tela, com som e vibração, mesmo com o app em segundo plano.</p>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm">
            {granted && <span className="inline-flex items-center gap-1 text-green-400"><Check className="w-4 h-4" /> Ativado</span>}
            {denied && <span className="inline-flex items-center gap-1 text-red-400"><X className="w-4 h-4" /> Bloqueado</span>}
            {!granted && !denied && !unsupported && <span className="text-muted-foreground">Aguardando permissão</span>}
            {unsupported && <span className="text-yellow-400">Use o aplicativo Android para receber notificações push.</span>}
          </span>
          {!granted && !unsupported && <button onClick={request} disabled={subscribing} className="h-9 px-4 rounded-xl bg-red-600 text-white text-sm font-medium flex items-center gap-2">{subscribing && <Loader2 className="w-4 h-4 animate-spin" />} Ativar alertas de emergência</button>}
          {granted && <button onClick={request} disabled={subscribing} className="h-9 px-4 rounded-xl bg-green-600 text-white text-sm font-medium flex items-center gap-2">{subscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Dispositivo registrado</button>}
        </div>
        {subOk === "ok" && <p className="text-xs text-green-400 flex items-center gap-1"><Check className="w-3 h-3" /> Dispositivo pronto para receber push de emergência.</p>}
        {subOk === "fail" && <p className="text-xs text-red-400 flex items-center gap-1"><X className="w-3 h-3" /> Não foi possível registrar o push. Verifique a permissão e tente novamente.</p>}
      </div>

      {denied && (
        <div className="rounded-2xl bg-yellow-500/10 border border-yellow-500/30 p-4 space-y-3">
          <div className="flex items-start gap-2"><ShieldAlert className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" /><div><p className="text-sm font-semibold text-yellow-200">⚠️ Alertas de emergência desativados</p><p className="text-xs text-yellow-200/80 mt-1">Ative as notificações do SOS Entregador nas configurações do celular.</p></div></div>
          <button onClick={openSettings} className="w-full h-11 rounded-xl bg-yellow-500/20 border border-yellow-500/40 text-yellow-100 text-sm font-bold flex items-center justify-center gap-2"><SettingsIcon className="w-4 h-4" /> ATIVAR NAS CONFIGURAÇÕES</button>
          {showDeniedGuide && <div className="text-xs text-yellow-200/80 space-y-1.5 pt-1"><p className="font-medium text-yellow-200">Android:</p><p>Configurações → Aplicativos → SOS Entregador → Notificações → ative "Permitir notificações".</p><p>Também deixe som, vibração e notificações na tela de bloqueio ativados.</p></div>}
        </div>
      )}

      <div className="rounded-2xl bg-orange-500/10 border border-orange-500/30 p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-orange-300"><BatteryWarning className="w-4 h-4" /> Economia de bateria</div>
        <p className="text-xs text-orange-200/80">No Android, a economia de bateria pode impedir ou atrasar os alertas de emergência.</p>
        <p className="text-xs text-orange-200/70">Se os alertas não chegarem, coloque o SOS Entregador como "Sem restrições" em Configurações → Bateria → SOS Entregador.</p>
      </div>

      <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-red-300"><Lock className="w-4 h-4" /> Tela de bloqueio</div>
        <p className="text-xs text-red-200/80">O canal de emergência usa prioridade máxima, som padrão e vibração. O Android ainda pode aplicar as preferências do usuário para notificações e economia de energia.</p>
      </div>
    </div>
  );
}
