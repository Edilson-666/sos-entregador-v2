import React from "react";
import { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";

export default function StatesTable({ users, onSelect }) {
  const rows = ESTADOS_LIST.map(([uf]) => {
    const inState = users.filter((u) => u.estado === uf);
    return {
      uf,
      nome: estadoNome(uf),
      total: inState.length,
      verificados: inState.filter((u) => u.status_verificacao === "verificado").length,
      pendentes: inState.filter((u) => u.status_verificacao === "pendente" || u.status_verificacao === "em_analise").length,
      bloqueados: inState.filter((u) => u.bloqueado).length,
    };
  }).filter((r) => r.total > 0).sort((a, b) => b.total - a.total);

  return (
    <div className="rounded-2xl border border-border overflow-hidden">
      <div className="grid grid-cols-5 gap-1 px-3 py-2 bg-muted/50 text-xs font-medium text-muted-foreground">
        <span className="col-span-2">Estado</span>
        <span className="text-right">Total</span>
        <span className="text-right">Verif.</span>
        <span className="text-right">Bloq.</span>
      </div>
      {rows.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhum usuário cadastrado.</p>}
      {rows.map((r) => (
        <button key={r.uf} onClick={() => onSelect(r.uf)} className="grid grid-cols-5 gap-1 w-full px-3 py-2.5 text-sm text-left hover:bg-muted/40 border-t border-border">
          <span className="col-span-2 truncate">{r.nome} <span className="text-muted-foreground">({r.uf})</span></span>
          <span className="text-right font-medium">{r.total.toLocaleString("pt-BR")}</span>
          <span className="text-right text-green-400">{r.verificados.toLocaleString("pt-BR")}</span>
          <span className="text-right text-yellow-400">{r.pendentes.toLocaleString("pt-BR")}</span>
        </button>
      ))}
      {rows.length > 0 && (
        <div className="grid grid-cols-5 gap-1 px-3 py-2 bg-muted/30 text-xs font-medium border-t border-border">
          <span className="col-span-2">Total geral</span>
          <span className="text-right">{rows.reduce((s, r) => s + r.total, 0).toLocaleString("pt-BR")}</span>
          <span className="text-right text-green-400">{rows.reduce((s, r) => s + r.verificados, 0)}</span>
          <span className="text-right text-yellow-400">{rows.reduce((s, r) => s + r.pendentes, 0)}</span>
        </div>
      )}
    </div>
  );
}