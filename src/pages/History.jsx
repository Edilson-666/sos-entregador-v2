import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import { formatDistance } from "@/lib/geo";
import { Link } from "react-router-dom";
import { History as HistoryIcon } from "lucide-react";
import PullToRefresh from "@/components/PullToRefresh";
import { formatDateTimeBR } from "@/lib/timezone";

export default function History() {
  const [tab, setTab] = useState("pedidos");
  const [pedidos, setPedidos] = useState([]);
  const [ajudei, setAjudei] = useState([]);
  const [me, setMe] = useState(null);

  const loadData = useCallback(async () => {
    const u = await api.auth.me();
    setMe(u);
    setPedidos(await api.entities.EmergencyAlert.filter({ user_id: u.id }, "-created_date"));
    const rs = await api.entities.EmergencyResponder.filter({ user_id: u.id }, "-created_date");
    const alerts = await Promise.all(rs.map((r) => api.entities.EmergencyAlert.get(r.emergency_id)));
    setAjudei(rs.map((r, i) => ({ ...r, alert: alerts[i] })).filter((x) => x.alert));
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <PullToRefresh onRefresh={loadData}>
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Histórico</h1>

      <div className="flex rounded-2xl border border-border p-1">
        <button
          onClick={() => setTab("pedidos")}
          className={`flex-1 h-10 rounded-xl text-sm font-medium ${tab === "pedidos" ? "bg-red-600 text-white" : ""}`}
        >
          Meus pedidos
        </button>
        <button
          onClick={() => setTab("ajudei")}
          className={`flex-1 h-10 rounded-xl text-sm font-medium ${tab === "ajudei" ? "bg-red-600 text-white" : ""}`}
        >
          Ajudei outros
        </button>
      </div>

      {tab === "pedidos" && (
        <div className="space-y-3">
          {pedidos.length === 0 && <EmptyState text="Você ainda não pediu ajuda." />}
          {pedidos.map((a) => (
            <Link key={a.id} to={`/emergencia/${a.id}`} className="block rounded-2xl border border-border p-4 hover:bg-muted">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-medium">{a.tipo}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTimeBR(a.created_date)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span>Notificados: {a.notificados_count || 0}</span>
                <span>Ajudaram: {a.aceitaram_count || 0}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === "ajudei" && (
        <div className="space-y-3">
          {ajudei.length === 0 && <EmptyState text="Você ainda não ajudou outros entregadores." />}
          {ajudei.map((r) => (
            <Link key={r.id} to={`/emergencia/${r.emergency_id}`} className="block rounded-2xl border border-border p-4 hover:bg-muted">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-medium">{r.alert.tipo}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTimeBR(r.alert.created_date)}</p>
                </div>
                <StatusBadge status={r.status === "chegou" ? "resolvida" : r.status} />
              </div>
              {r.distance != null && <p className="text-xs text-muted-foreground">Distância: {formatDistance(r.distance)}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}

function EmptyState({ text }) {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <HistoryIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
      <p className="text-sm">{text}</p>
    </div>
  );
}