import React from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateOnlyBR } from "@/lib/timezone";

export const ALERT_TYPES = {
  reuniao: { label: "Reunião", emoji: "📢", color: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
  encontro: { label: "Encontro", emoji: "🏍️", color: "bg-orange-500/15 text-orange-300 border-orange-500/30" },
  evento: { label: "Evento", emoji: "📅", color: "bg-purple-500/15 text-purple-300 border-purple-500/30" },
  aviso: { label: "Aviso importante", emoji: "⚠️", color: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30" },
  seguranca: { label: "Segurança", emoji: "🛡️", color: "bg-red-500/15 text-red-300 border-red-500/30" },
  comunicado: { label: "Comunicado", emoji: "📣", color: "bg-green-500/15 text-green-300 border-green-500/30" },
};

export default function AlertCard({ alert }) {
  const t = ALERT_TYPES[alert.tipo] || ALERT_TYPES.comunicado;
  return (
    <Link
      to={`/alerta/${alert.id}`}
      className="block rounded-2xl bg-card border border-border p-4 hover:bg-muted/60 transition"
    >
      <div className="flex items-start gap-3">
        <div className={cn("flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-lg border", t.color)}>
          {t.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-full border", t.color)}>{t.label}</span>
            <span className="text-xs text-muted-foreground">por {alert.leader_name || "Líder"}</span>
          </div>
          <p className="font-medium text-sm text-foreground mt-1 truncate">{alert.titulo}</p>
          {alert.descricao && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{alert.descricao}</p>}
          <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
            {alert.data_evento && (
              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDateOnlyBR(alert.data_evento)}</span>
            )}
            {alert.horario && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{alert.horario}</span>}
            {(alert.local || alert.cidade) && (
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{alert.local || alert.cidade}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}