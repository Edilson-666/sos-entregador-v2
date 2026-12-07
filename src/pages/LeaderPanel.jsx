import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import AlertCard from "@/components/AlertCard";
import { Megaphone, Users, Send, Crown, ShieldAlert } from "lucide-react";

export default function LeaderPanel() {
  const [me, setMe] = useState(null);
  const [alerts, setAlerts] = useState([]);

  const load = async () => {
    const u = await api.auth.me();
    setMe(u);
    if (u.role === "lider_estadual" && u.lider_ativo) {
      setAlerts(await api.entities.RegionalAlert.filter({ leader_id: u.id }, "-created_date", 50));
    }
  };

  useEffect(() => { load(); }, []);

  if (!me) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-500 rounded-full animate-spin" /></div>;

  if (me.role !== "lider_estadual") {
    return (
      <div className="text-center py-16">
        <ShieldAlert className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
        <p className="font-medium text-foreground">Acesso restrito</p>
        <p className="text-sm text-muted-foreground">Somente líderes estaduais.</p>
      </div>
    );
  }

  if (!me.lider_ativo) {
    return (
      <div className="text-center py-16">
        <Crown className="w-10 h-10 mx-auto text-yellow-500 mb-2" />
        <p className="font-medium text-foreground">Seu perfil de líder está inativo</p>
        <p className="text-sm text-muted-foreground">Aguarde a ativação pelo administrador.</p>
      </div>
    );
  }

  const alcance = alerts.reduce((s, a) => s + (a.destinatarios_estimados || 0), 0);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-yellow-600/20 to-red-600/20 border border-yellow-500/30 p-4 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-1">
          <Crown className="w-5 h-5 text-yellow-400" />
          <span className="font-bold text-foreground">Painel do Líder Estadual</span>
        </div>
        <p className="text-sm text-muted-foreground">{me.nome_completo || me.full_name} • {me.lider_estado}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-card border border-border p-4 text-center">
          <Megaphone className="w-5 h-5 mx-auto text-blue-500 mb-1" />
          <p className="text-2xl font-black text-foreground">{alerts.length}</p>
          <p className="text-xs text-muted-foreground">Alertas enviados</p>
        </div>
        <div className="rounded-2xl bg-card border border-border p-4 text-center">
          <Users className="w-5 h-5 mx-auto text-green-500 mb-1" />
          <p className="text-2xl font-black text-foreground">{alcance}</p>
          <p className="text-xs text-muted-foreground">Alcançados (estimado)</p>
        </div>
      </div>

      <Link to="/lider/novo-alerta" className="w-full h-14 rounded-2xl bg-red-600 text-white font-bold text-lg flex items-center justify-center gap-2 hover:bg-red-700">
        <Send className="w-5 h-5" /> Novo alerta
      </Link>

      <div>
        <p className="text-sm font-medium text-muted-foreground mb-2">Meus alertas</p>
        <div className="space-y-3">
          {alerts.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Você ainda não enviou alertas.</p>}
          {alerts.map((a) => <AlertCard key={a.id} alert={a} />)}
        </div>
      </div>
    </div>
  );
}