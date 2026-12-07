import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/api/client";
import { Link } from "react-router-dom";
import { Bell, Trash2 } from "lucide-react";
import PullToRefresh from "@/components/PullToRefresh";
import { formatDateTimeBR } from "@/lib/timezone";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [me, setMe] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    const u = await api.auth.me();
    setMe(u);
    const list = await api.entities.Notification.filter({ user_id: u.id }, "-created_date", 100);
    setNotifications(list);
    // Marca como lidas
    const unread = list.filter((n) => !n.read);
    if (unread.length) {
      await api.entities.Notification.bulkUpdate(unread.map((n) => ({ id: n.id, read: true })));
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const deleteAllNotifications = async () => {
    if (!notifications.length || deleting) return;

    const confirmed = window.confirm(
      "Tem certeza que deseja apagar todas as notificações exibidas? Esta ação não pode ser desfeita."
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      // A exclusão é feita uma a uma porque a API da entidade não possui bulkDelete.
      await Promise.all(notifications.map((n) => api.entities.Notification.delete(n.id)));
      setNotifications([]);
    } catch (error) {
      console.error("[SOS] Erro ao apagar notificações", error);
      await loadData();
      window.alert("Não foi possível apagar todas as notificações. Tente novamente.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PullToRefresh onRefresh={loadData}>
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Notificações</h1>
        {notifications.length > 0 && (
          <button
            type="button"
            onClick={deleteAllNotifications}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-3 py-2 text-xs font-medium text-red-500 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? "Apagando..." : "Apagar todas"}
          </button>
        )}
      </div>
      {notifications.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Bell className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Nenhuma notificação.</p>
        </div>
      )}
      {notifications.map((n) => (
        <div key={n.id} className={`rounded-2xl border p-4 ${n.read ? "border-border" : "border-red-500/30 bg-red-500/10"}`}>
          <p className="font-medium text-sm">{n.title}</p>
          <p className="text-sm text-muted-foreground mt-0.5">{n.body}</p>
          <p className="text-xs text-muted-foreground mt-1">{formatDateTimeBR(n.created_date)}</p>
          {n.type === "beneficio_novo" && n.benefit_id && (
            <Link to={`/beneficio/${n.benefit_id}`} className="text-xs text-red-500 font-medium mt-1 inline-block">Ver benefício →</Link>
          )}
          {n.emergency_id && (
            <Link
              to={n.type === "sos_proximo" ? `/emergencia/${n.emergency_id}/responder` : n.type === "alerta_regional" ? `/alerta/${n.emergency_id}` : `/emergencia/${n.emergency_id}`}
              className="text-xs text-red-500 font-medium mt-1 inline-block"
            >
              {n.type === "sos_proximo" ? "Aceitar e ver endereço →" : n.type === "alerta_regional" ? "Ver alerta →" : "Ver ocorrência →"}
            </Link>
          )}
        </div>
      ))}
    </div>
    </PullToRefresh>
  );
}