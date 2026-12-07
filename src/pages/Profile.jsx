import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import UserAvatar from "@/components/UserAvatar";
import { Star, MapPin, Bike, Calendar, Shield, Award, ShieldCheck, Pencil, History } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDateBR } from "@/lib/timezone";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ ajudou: 0, pediu: 0 });

  useEffect(() => {
    api.auth.me().then(async (me) => {
      setUser(me);
      const ajudou = await api.entities.EmergencyResponder.filter({ user_id: me.id, status: "chegou" });
      const pediu = await api.entities.EmergencyAlert.filter({ user_id: me.id });
      setStats({ ajudou: ajudou.length, pediu: pediu.length });
    });
  }, []);

  if (!user) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border p-5 text-center">
        <UserAvatar user={user} size="lg" className="mx-auto mb-3" />
        <div className="flex items-center justify-center gap-1.5">
          <h2 className="text-lg font-bold">{user.nome_completo || user.full_name}</h2>
          {user.status_verificacao === "verificado" && (
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-green-400">
              <ShieldCheck className="w-4 h-4" /> Verificado
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{user.nome_preferido && `Conhecido como ${user.nome_preferido}`}</p>
        {user.status_verificacao !== "verificado" && <div className="flex justify-center mt-2"><StatusBadge status={user.status_verificacao} /></div>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border p-4 text-center">
          <Award className="w-5 h-5 mx-auto text-green-600 mb-1" />
          <p className="text-2xl font-bold">{stats.ajudou}</p>
          <p className="text-xs text-muted-foreground">Vezes que ajudei</p>
        </div>
        <div className="rounded-2xl border border-border p-4 text-center">
          <Star className="w-5 h-5 mx-auto text-yellow-500 mb-1" />
          <p className="text-2xl font-bold">{(user.reputacao || 5).toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">Reputação</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-3 text-sm">
        {user.cidade && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" /> {user.cidade}{user.estado && ` - ${user.estado}`}</div>}
        {user.plataforma && <div className="flex items-center gap-2"><Bike className="w-4 h-4 text-muted-foreground" /> {user.plataforma}</div>}
        <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-muted-foreground" /> Entrou em {formatDateBR(user.created_date)}</div>
        {user.telefone && <div className="flex items-center gap-2"><span className="w-4 h-4 text-muted-foreground text-center">📞</span> {user.telefone}</div>}
      </div>

      <div className="space-y-2">
        <Link to="/perfil/editar" className="block w-full h-12 rounded-2xl bg-red-600 text-white font-medium flex items-center justify-center gap-2 hover:bg-red-700">
          <Pencil className="w-4 h-4" /> Editar perfil
        </Link>
        <Link to="/verificacao" className="block w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-2 hover:bg-muted">
          <Shield className="w-4 h-4" /> Verificação de identidade
        </Link>
        <Link to="/historico" className="block w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-2 hover:bg-muted">
          <History className="w-4 h-4" /> Histórico de ocorrências
        </Link>
        <Link to="/denunciar" className="block w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center hover:bg-muted">
          Fazer denúncia
        </Link>
        <Link to="/privacidade" className="block w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center hover:bg-muted">
          Política de privacidade
        </Link>
        <Link to="/termos" className="block w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center hover:bg-muted">
          Termos de uso
        </Link>
      </div>

      <button
        onClick={() => api.auth.logout("/welcome")}
        className="w-full h-12 rounded-2xl text-red-400 font-medium border border-red-500/40 hover:bg-red-500/10"
      >
        Sair da conta
      </button>
    </div>
  );
}