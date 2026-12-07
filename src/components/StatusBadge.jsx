import React from "react";
import { cn } from "@/lib/utils";

const styles = {
  pendente: "bg-yellow-500/15 text-yellow-300",
  em_analise: "bg-blue-500/15 text-blue-300",
  verificado: "bg-green-500/15 text-green-300",
  reprovado: "bg-red-500/15 text-red-300",
  bloqueado: "bg-red-500/15 text-red-300",
  ativa: "bg-green-500/15 text-green-300",
  expirada: "bg-red-500/15 text-red-300",
  cancelada: "bg-muted text-muted-foreground",
  pagamento_pendente: "bg-orange-500/15 text-orange-300",
  teste: "bg-purple-500/15 text-purple-300",
  sos_acionado: "bg-red-500/15 text-red-300",
  procurando: "bg-yellow-500/15 text-yellow-300",
  notificados: "bg-blue-500/15 text-blue-300",
  ajuda_caminho: "bg-orange-500/15 text-orange-300",
  ajuda_chegou: "bg-green-500/15 text-green-300",
  resolvida: "bg-muted text-muted-foreground",
  oficial: "bg-purple-500/15 text-purple-300",
  aberta: "bg-yellow-500/15 text-yellow-300",
  arquivada: "bg-muted text-muted-foreground",
  agendado: "bg-blue-500/15 text-blue-300",
  ativo: "bg-green-500/15 text-green-300",
  encerrado: "bg-muted text-muted-foreground",
  pausado: "bg-yellow-500/15 text-yellow-300",
  expirado: "bg-muted text-muted-foreground",
};

const labels = {
  pendente: "Pendente",
  em_analise: "Em análise",
  verificado: "Verificado",
  reprovado: "Reprovado",
  bloqueado: "Bloqueado",
  ativa: "Ativa",
  expirada: "Expirada",
  cancelada: "Cancelada",
  pagamento_pendente: "Pagamento pendente",
  teste: "Período de teste",
  sos_acionado: "SOS acionado",
  procurando: "Procurando entregadores",
  notificados: "Entregadores notificados",
  ajuda_caminho: "Ajuda a caminho",
  ajuda_chegou: "Ajuda chegou",
  resolvida: "Resolvida",
  oficial: "Emergência oficial",
  aberta: "Aberta",
  arquivada: "Arquivada",
  agendado: "Agendado",
  ativo: "Ativo",
  encerrado: "Encerrado",
  pausado: "Pausado",
  expirado: "Expirado",
};

export default function StatusBadge({ status, className }) {
  const style = styles[status] || "bg-muted text-muted-foreground";
  const label = labels[status] || status;
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-transparent", style, className)}>
      {label}
    </span>
  );
}