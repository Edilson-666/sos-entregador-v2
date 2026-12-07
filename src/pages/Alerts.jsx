import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { Plus, Loader2, Megaphone, Eye, ThumbsUp, Hand } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import PullToRefresh from "@/components/PullToRefresh";

function fmtDist(m) {
  if (m == null) return "—";
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

export default function Alerts() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("recebidos");

  const load = async (markRead = false) => {
    setLoading(true);
    try {
      const r = await api.functions.invoke("proximityAlertList", { markRead });
      setData(r?.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { load(true); }, []);

  useEffect(() => {
    const unsub = api.entities.ProximityAlertRecipient.subscribe((event) => {
      if (event?.type === "create") load(false);
    });
    return unsub;
  }, []);

  const list = tab === "recebidos" ? (data?.received || []) : (data?.mine || []);
  const newCount = data?.new_count || 0;

  return (
    <PullToRefresh onRefresh={() => load(false)}>
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2"><Megaphone className="w-5 h-5 text-yellow-500" /> Alertas</h1>
        <button onClick={() => navigate("/alerta-proximidade/novo")} className="h-10 px-4 rounded-xl bg-yellow-500 text-yellow-950 font-bold text-sm flex items-center gap-1.5 active:scale-95 transition">
          <Plus className="w-4 h-4" /> Criar alerta
        </button>
      </div>

      <div className="rounded-2xl bg-yellow-500/10 border border-yellow-500/30 p-3 text-xs">
        <span className="font-medium text-yellow-700 dark:text-yellow-300">🟡 Atenção</span>
        <span className="text-muted-foreground"> — avise os entregadores próximos. Para emergência, use o SOS 🔴.</span>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setTab("recebidos")} className={`flex-1 h-9 rounded-full text-sm font-medium transition ${tab === "recebidos" ? "bg-yellow-500 text-yellow-950" : "border border-border"}`}>
          Recebidos {newCount > 0 ? `(${newCount})` : ""}
        </button>
        <button onClick={() => setTab("meus")} className={`flex-1 h-9 rounded-full text-sm font-medium transition ${tab === "meus" ? "bg-yellow-500 text-yellow-950" : "border border-border"}`}>
          Meus alertas
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
      ) : list.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-10">
          {tab === "recebidos" ? "Nenhum alerta recebido no momento." : "Você ainda não criou alertas."}
        </p>
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <button key={a.id} onClick={() => navigate(`/alerta-proximidade/${a.id}`)} className="w-full text-left rounded-2xl border border-border bg-card p-3 hover:bg-muted/40 active:scale-[0.99] transition">
              <div className="flex items-center gap-2 mb-1">
                {a.user_foto ? (
                  <img src={a.user_foto} alt="" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold">{(a.user_name || "E")[0]}</div>
                )}
                <span className="text-sm font-medium truncate flex-1">{a.user_name}</span>
                {a.user_verificado && <span className="text-xs text-green-500">✓</span>}
                <StatusBadge status={a.status} />
              </div>
              {a.message && <p className="text-sm line-clamp-2 mb-1">{a.message}</p>}
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {tab === "recebidos" && a.my_distance != null && <span>📍 {fmtDist(a.my_distance)}</span>}
                <span>{a.has_audio ? "🎤 áudio" : "✍️ texto"}</span>
                <span>🟡 {a.radius_meters >= 1000 ? "1 km" : "500 m"}</span>
                <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {a.views_count || 0}</span>
                <span className="flex items-center gap-0.5"><ThumbsUp className="w-3 h-3" /> {a.likes_count || 0}</span>
                <span className="flex items-center gap-0.5"><Hand className="w-3 h-3" /> {a.thanks_count || 0}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}