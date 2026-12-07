import React, { useState } from "react";
import { X, Search, Crown, ShieldCheck } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";

export default function LeaderAddPicker({ users, onClose, onPick }) {
  const [q, setQ] = useState("");

  const candidates = users
    .filter((u) => u.role !== "lider_estadual" && !u.bloqueado)
    .filter((u) => {
      const s = q.toLowerCase();
      if (!s) return true;
      return (
        (u.nome_completo || u.full_name || "").toLowerCase().includes(s) ||
        (u.email || "").toLowerCase().includes(s) ||
        (u.telefone || "").toLowerCase().includes(s) ||
        (u.cidade || "").toLowerCase().includes(s) ||
        (u.estado || "").toLowerCase().includes(s)
      );
    })
    .sort((a, b) => {
      // Verificados primeiro
      const av = a.status_verificacao === "verificado" ? 0 : 1;
      const bv = b.status_verificacao === "verificado" ? 0 : 1;
      if (av !== bv) return av - bv;
      return (a.nome_completo || a.full_name || "").localeCompare(b.nome_completo || b.full_name || "");
    });

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[85vh] flex flex-col border border-border">
        <div className="flex justify-between items-center p-4 border-b border-border">
          <h3 className="font-bold flex items-center gap-2"><Crown className="w-5 h-5 text-yellow-400" /> Adicionar Líder Estadual</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-3">
          <p className="text-xs text-muted-foreground mb-2">Selecione um usuário existente para promover a líder. Depois você definirá os estados autorizados.</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, e-mail, telefone, cidade..." className="w-full h-10 pl-10 pr-3 rounded-xl border border-border bg-background text-sm" autoFocus />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-2">
          {candidates.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum usuário encontrado.</p>}
          {candidates.map((u) => (
            <button key={u.id} onClick={() => onPick(u)} className="w-full text-left rounded-2xl border border-border bg-background p-3 hover:bg-muted/40 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-sm font-bold flex-shrink-0">{(u.nome_completo || u.full_name || "U")[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{u.nome_completo || u.full_name}</p>
                <p className="text-xs text-muted-foreground truncate">{u.email} • {u.cidade || "—"} / {u.estado || "—"}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {u.status_verificacao === "verificado" ? <ShieldCheck className="w-4 h-4 text-green-400" /> : <StatusBadge status={u.status_verificacao} />}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}