import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Link } from "react-router-dom";
import { MapPin, Bell, Trash2, Loader2, Check, X, Sun, Volume2, VolumeX, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/use-toast";
import { applyThemePreference, getLocalTheme } from "@/lib/theme";
import { nativePushSupported, registerNativePush } from "@/lib/nativePush";
import { PushNotifications } from "@capacitor/push-notifications";

export default function Settings() {
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pushPerm, setPushPerm] = useState("default");
  const [pushEnabling, setPushEnabling] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tema, setTema] = useState(getLocalTheme() || "escuro");
  const isNative = nativePushSupported();

  useEffect(() => { api.auth.me().then(setUser); }, []);
  useEffect(() => { if (user) setTema(user.tema || getLocalTheme() || "escuro"); }, [user]);

  useEffect(() => {
    let cancelled = false;
    const loadPushPermission = async () => {
      if (!isNative) return;
      try {
        const status = await PushNotifications.checkPermissions();
        if (!cancelled) setPushPerm(status.receive);
      } catch {
        if (!cancelled) setPushPerm("unsupported");
      }
    };
    loadPushPermission();
    return () => { cancelled = true; };
  }, [isNative]);

  const update = async (field, value) => {
    const previous = user?.[field];
    setUser({ ...user, [field]: value });
    setSaving(true);
    try {
      await api.entities.User.update(user.id, { [field]: value });
    } catch (e) {
      setUser((current) => ({ ...current, [field]: previous }));
      toast({ title: "Erro ao salvar", description: e?.message || "Tente novamente." });
    } finally {
      setSaving(false);
    }
  };

  const handleTema = async (t) => {
    setTema(t);
    applyThemePreference(t);
    try {
      await api.auth.updateMe({ tema: t });
      setUser({ ...user, tema: t });
    } catch (e) {
      toast({ title: "Erro ao salvar tema", description: e?.message || "Tente novamente." });
    }
  };

  const refreshPush = async () => {
    try {
      if (!nativePushSupported()) { setPushPerm("unsupported"); return; }
      const status = await PushNotifications.checkPermissions();
      setPushPerm(status.receive);
    } catch {
      setPushPerm("unsupported");
    }
  };

  const handleEnable = async () => {
    setPushEnabling(true);
    try {
      if (!nativePushSupported()) {
        toast({ title: "Abra o aplicativo", description: "As notificações push funcionam somente no aplicativo SOS Entregador." });
        return;
      }
      const result = await registerNativePush();
      await refreshPush();
      if (!result?.ok) {
        toast({ title: "Não foi possível ativar as notificações", description: result?.reason || "Verifique as permissões do dispositivo e tente novamente." });
      }
    } catch (e) {
      toast({ title: "Erro nas notificações", description: e?.message || "Tente novamente." });
    } finally {
      setPushEnabling(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.functions.invoke("accountDelete", {});
      api.auth.logout("/welcome");
    } catch (e) {
      setDeleting(false);
      setDeleteOpen(false);
      toast({ title: "Erro ao excluir conta", description: e?.message || "Tente novamente." });
    }
  };

  if (!user) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;

  const soundEnabled = user.receber_som_notificacoes !== false;
  const vibrationEnabled = user.vibrar_notificacoes !== false;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Configurações</h1>

      <div className="rounded-2xl border border-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium"><Sun className="w-4 h-4" /> Aparência</div>
        <p className="text-xs text-muted-foreground">Tema do aplicativo:</p>
        <div className="space-y-2">
          {[{ v: "claro", l: "☀️ Claro" }, { v: "escuro", l: "🌙 Escuro" }, { v: "auto", l: "⚙️ Automático" }].map((opt) => {
            const sel = tema === opt.v;
            return <button key={opt.v} onClick={() => handleTema(opt.v)} className={`w-full flex items-center gap-3 text-left p-3 rounded-xl border-2 text-sm transition ${sel ? "border-red-600 bg-red-600/15 text-red-500" : "border-border bg-background hover:bg-muted"}`}><span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${sel ? "border-red-600 bg-red-600" : "border-muted-foreground/50"}`}>{sel && <span className="w-2 h-2 rounded-full bg-white" />}</span><span className={sel ? "font-medium" : ""}>{opt.l}</span></button>;
          })}
        </div>
        <p className="text-xs text-muted-foreground">A preferência é salva na sua conta e vale em todos os seus dispositivos. Em “Automático”, o tema segue o sistema operacional.</p>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium"><MapPin className="w-4 h-4" /> Localização</div>
        <p className="text-xs text-muted-foreground">Compartilhar minha localização:</p>
        <div className="space-y-2">
          {[{ v: "emergencia", l: "Durante uma emergência" }, { v: "disponivel", l: "Enquanto estou disponível" }, { v: "nunca", l: "Nunca" }].map((opt) => {
            const sel = user.localizacao_compartilhada === opt.v;
            return <button key={opt.v} onClick={() => update("localizacao_compartilhada", opt.v)} className={`w-full flex items-center gap-3 text-left p-3 rounded-xl border-2 text-sm transition ${sel ? "border-red-600 bg-red-600/15 text-red-400" : "border-border bg-background hover:bg-muted"}`}><span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${sel ? "border-red-600 bg-red-600" : "border-muted-foreground/50"}`}>{sel && <span className="w-2 h-2 rounded-full bg-white" />}</span><span className={sel ? "font-medium" : ""}>{opt.l}</span></button>;
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium"><Bell className="w-4 h-4" /> Alertas</div>
        <div>
          <button onClick={() => update("receber_alertas", !user.receber_alertas)} className="w-full flex items-center justify-between"><span className="text-sm">Receber alertas de SOS próximos</span><div className={`w-12 h-7 rounded-full p-1 transition ${user.receber_alertas ? "bg-green-500" : "bg-muted"}`}><div className={`w-5 h-5 rounded-full bg-white transition-transform ${user.receber_alertas ? "translate-x-5" : ""}`} /></div></button>
          <p className="text-xs text-muted-foreground mt-1.5">Quando ativado, você poderá receber alertas de emergência de entregadores próximos.</p>
          {!user.receber_alertas && <p className="text-xs text-yellow-500 mt-1">Desativado: você pode deixar de receber pedidos de ajuda de outros entregadores.</p>}
        </div>
        <Link to="/notificacoes-permissao" className="w-full h-10 rounded-xl border border-border text-sm font-medium flex items-center justify-center gap-2 hover:bg-muted"><Bell className="w-4 h-4" /> Ativar notificações de emergência</Link>
        <button onClick={() => update("receber_alertas_regionais", user.receber_alertas_regionais === false)} className="w-full flex items-center justify-between"><span className="text-sm">Receber alertas regionais (reuniões, encontros, avisos)</span><div className={`w-12 h-7 rounded-full p-1 transition ${user.receber_alertas_regionais !== false ? "bg-green-500" : "bg-muted"}`}><div className={`w-5 h-5 rounded-full bg-white transition-transform ${user.receber_alertas_regionais !== false ? "translate-x-5" : ""}`} /></div></button>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium"><Smartphone className="w-4 h-4" /> Som e vibração</div>
        <p className="text-xs text-muted-foreground">Controle como os alertas SOS chegam no seu Android.</p>

        <button onClick={() => update("receber_som_notificacoes", !soundEnabled)} className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-muted transition">
          <span className="flex items-center gap-3 text-sm">
            {soundEnabled ? <Volume2 className="w-5 h-5 text-red-500" /> : <VolumeX className="w-5 h-5 text-muted-foreground" />}
            <span><span className="block font-medium">Som das notificações</span><span className="block text-xs text-muted-foreground mt-0.5">{soundEnabled ? "Som padrão do Android" : "Silencioso"}</span></span>
          </span>
          <div className={`w-12 h-7 rounded-full p-1 transition ${soundEnabled ? "bg-green-500" : "bg-muted"}`}><div className={`w-5 h-5 rounded-full bg-white transition-transform ${soundEnabled ? "translate-x-5" : ""}`} /></div>
        </button>

        <button onClick={() => update("vibrar_notificacoes", !vibrationEnabled)} className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-muted transition">
          <span className="flex items-center gap-3 text-sm"><span className="text-lg">📳</span><span><span className="block font-medium">Vibração</span><span className="block text-xs text-muted-foreground mt-0.5">{vibrationEnabled ? "Ativada" : "Desativada"}</span></span></span>
          <div className={`w-12 h-7 rounded-full p-1 transition ${vibrationEnabled ? "bg-green-500" : "bg-muted"}`}><div className={`w-5 h-5 rounded-full bg-white transition-transform ${vibrationEnabled ? "translate-x-5" : ""}`} /></div>
        </button>

        <p className="text-xs text-muted-foreground">O som usado é o som padrão de notificações definido pelo Android. O sistema também pode limitar som ou vibração quando o aparelho estiver no modo silencioso, Não Perturbe ou com o canal de notificações bloqueado.</p>
      </div>

      {isNative && (
        <div className="rounded-2xl border border-border p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium"><Bell className="w-4 h-4" /> Notificações push</div>
          <div className="flex items-center justify-between">
            <span className="text-sm">
              {pushPerm === "granted" && <span className="inline-flex items-center gap-1 text-green-400"><Check className="w-4 h-4" /> Notificações ativadas</span>}
              {pushPerm === "denied" && <span className="inline-flex items-center gap-1 text-red-400"><X className="w-4 h-4" /> Notificações bloqueadas</span>}
              {(pushPerm === "default" || pushPerm === "prompt" || pushPerm === "prompt-with-rationale") && <span className="text-muted-foreground">Permissão de notificações pendente</span>}
              {pushPerm === "unsupported" && <span className="text-muted-foreground">Notificações nativas indisponíveis</span>}
            </span>
            {pushPerm !== "granted" && <button onClick={handleEnable} disabled={pushEnabling} className="h-9 px-4 rounded-xl bg-red-600 text-white text-sm font-medium flex items-center gap-2">{pushEnabling && <Loader2 className="w-4 h-4 animate-spin" />} Ativar notificações</button>}
            {pushPerm === "granted" && <button onClick={handleEnable} disabled={pushEnabling} className="h-9 px-4 rounded-xl bg-green-600 text-white text-sm font-medium flex items-center gap-2">{pushEnabling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Registrar dispositivo</button>}
          </div>
          <p className="text-xs text-muted-foreground">O SOS Entregador usa notificações nativas do Firebase para alertas de emergência, inclusive com o aplicativo fechado.</p>
          {pushPerm === "denied" && <p className="text-xs text-yellow-500">As notificações estão bloqueadas pelo Android. Ative “Permitir notificações” nas configurações do aplicativo SOS Entregador.</p>}
        </div>
      )}

      {saving && <p className="text-xs text-center text-muted-foreground">Salvando...</p>}

      <div className="rounded-2xl border border-red-500/30 p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-red-400 mb-2"><Trash2 className="w-4 h-4" /> Excluir conta</div>
        <p className="text-xs text-muted-foreground mb-3">Solicite a exclusão dos seus dados. Esta ação é irreversível.</p>
        <button onClick={() => setDeleteOpen(true)} className="w-full h-10 rounded-xl border border-red-500/40 text-red-400 text-sm font-medium hover:bg-red-500/10">Excluir minha conta</button>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir conta?</AlertDialogTitle><AlertDialogDescription>Esta ação é irreversível. Todos os seus dados — perfil, ocorrências, notificações, mensagens, avaliações e dispositivos — serão permanentemente removidos e você será desconectado.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel><Button onClick={confirmDelete} disabled={deleting} className="bg-red-600 text-white hover:bg-red-700">{deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Excluir conta</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
