import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Image } from "@/components/ui/image";
import StatusBadge from "@/components/StatusBadge";
import { estadoNome } from "@/components/StatePicker";
import BenefitForm from "@/components/admin/BenefitForm";
import { brDateStart, brDateEnd, brDateString, formatDateOnlyBR, formatDateTimeBR } from "@/lib/timezone";
import { Plus, Pencil, Pause, Play, X, Trash2, BarChart3, Eye, MousePointerClick, Users, Send, ChevronLeft } from "lucide-react";

function calcStatus(b) {
  if (b.paused) return "pausado";
  if (!b.start_date || !b.end_date) return "ativo";
  // Vigência no horário de Brasília (início/fim do dia brasileiro)
  const now = Date.now();
  if (now < brDateStart(b.start_date)) return "agendado";
  if (now > brDateEnd(b.end_date)) return "encerrado";
  return "ativo";
}

export default function BenefitsManager() {
  const [benefits, setBenefits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [bs, views, clicks] = await Promise.all([
        api.entities.Benefit.list("-created_date", 200),
        api.entities.BenefitView.list("-created_date", 1000),
        api.entities.BenefitClick.list("-created_date", 1000),
      ]);
      const vc = {}, cc = {};
      views.forEach((v) => { vc[v.benefit_id] = (vc[v.benefit_id] || 0) + 1; });
      clicks.forEach((c) => { cc[c.benefit_id] = (cc[c.benefit_id] || 0) + 1; });
      setBenefits(bs.map((b) => ({ ...b, _views: vc[b.id] || 0, _clicks: cc[b.id] || 0 })));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const pauseToggle = async (b) => { await api.entities.Benefit.update(b.id, { paused: !b.paused }); load(); };
  const encerrar = async (b) => {
    // Encerra com a data de ontem no horário de Brasília
    await api.entities.Benefit.update(b.id, { end_date: brDateString(new Date(Date.now() - 86400000)) });
    load();
  };
  const remove = async (b) => {
    if (!confirm("Excluir este anúncio permanentemente?")) return;
    await api.entities.Benefit.delete(b.id);
    load();
  };

  if (detail) return <BenefitMetricsView benefit={detail} onBack={() => setDetail(null)} />;

  return (
    <div className="space-y-3">
      <button onClick={() => { setEditing(null); setShowForm(true); }} className="w-full h-11 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2">
        <Plus className="w-4 h-4" /> Criar anúncio
      </button>

      {loading && <div className="flex justify-center py-8"><div className="w-7 h-7 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>}
      {!loading && benefits.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum anúncio criado ainda.</p>}

      {benefits.map((b) => {
        const st = calcStatus(b);
        return (
          <div key={b.id} className="rounded-2xl border border-border bg-card overflow-hidden">
            <button onClick={() => setDetail(b)} className="w-full text-left flex gap-3 p-3 hover:bg-muted/30">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                <Image src={b.image_url} fittingType="fill" className="w-full h-full" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{b.title}</p>
                <p className="text-xs text-muted-foreground truncate">{b.company_name}</p>
                <div className="mt-1"><StatusBadge status={st} /></div>
                <p className="text-xs text-muted-foreground mt-1">{formatDateOnlyBR(b.start_date)} → {formatDateOnlyBR(b.end_date)}</p>
              </div>
            </button>
            <div className="px-3 pb-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {b.audience_estimate || 0}</span>
              <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {b._views}</span>
              <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3" /> {b._clicks}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 px-3 pb-3">
              <Action icon={BarChart3} label="Métricas" onClick={() => setDetail(b)} cls="bg-blue-500/15 text-blue-300" />
              <Action icon={Pencil} label="Editar" onClick={() => { setEditing(b); setShowForm(true); }} cls="bg-muted text-foreground" />
              <Action icon={b.paused ? Play : Pause} label={b.paused ? "Reativar" : "Pausar"} onClick={() => pauseToggle(b)} cls="bg-yellow-500/15 text-yellow-300" />
              {st !== "encerrado" && <Action icon={X} label="Encerrar" onClick={() => encerrar(b)} cls="bg-orange-500/15 text-orange-300" />}
              <Action icon={Trash2} label="Excluir" onClick={() => remove(b)} cls="bg-red-500/15 text-red-300" />
            </div>
          </div>
        );
      })}

      {showForm && <BenefitForm initial={editing} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function Action({ icon: Icon, label, onClick, cls }) {
  return <button onClick={onClick} className={`text-xs px-2.5 py-1.5 rounded-full flex items-center gap-1 ${cls}`}><Icon className="w-3 h-3" /> {label}</button>;
}

function BenefitMetricsView({ benefit, onBack }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.functions.invoke("benefitMetrics", { benefit_id: benefit.id })
      .then(setMetrics)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [benefit.id]);

  const scope = benefit.area_mode === "brasil"
    ? "Brasil inteiro"
    : benefit.area_mode === "estados"
      ? (benefit.target_states || []).map(estadoNome).join(", ")
      : (benefit.target_cities || []).map((c) => c.split("|")[1]).join(", ");

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="w-4 h-4" /> Voltar à lista</button>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="aspect-video w-full bg-muted"><Image src={benefit.image_url} fittingType="fill" className="w-full h-full" /></div>
        <div className="p-4 space-y-1">
          <h2 className="font-bold">{benefit.title}</h2>
          <p className="text-xs text-muted-foreground">🏢 {benefit.company_name}</p>
          <p className="text-xs text-muted-foreground">📅 {formatDateOnlyBR(benefit.start_date)} → {formatDateOnlyBR(benefit.end_date)}</p>
          <p className="text-xs text-muted-foreground">📍 {scope}</p>
          <div className="pt-1"><StatusBadge status={calcStatus(benefit)} /></div>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">DESEMPENHO</p>
        {loading ? <div className="flex justify-center py-4"><div className="w-6 h-6 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div> : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Metric icon={Users} label="Público estimado" value={metrics?.audience_estimate ?? 0} />
              <Metric icon={Send} label="Notificações enviadas" value={metrics?.notifications_sent ?? 0} />
              <Metric icon={Eye} label="Visualizações (únicas)" value={metrics?.views_unique ?? 0} />
              <Metric icon={MousePointerClick} label="Cliques totais" value={metrics?.clicks_total ?? 0} />
              <Metric icon={Users} label="Cliques únicos" value={metrics?.clicks_unique ?? 0} />
              <Metric icon={BarChart3} label="CTR" value={metrics && metrics.ctr != null ? `${metrics.ctr.toFixed(1)}%` : "—"} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {metrics?.first_view
                ? <>Primeira visualização: {formatDateTimeBR(metrics.first_view)} · Última: {formatDateTimeBR(metrics.last_view)}</>
                : "Nenhuma visualização registrada ainda."}
            </p>
            {metrics && metrics.views_total === 0 && <p className="text-xs text-muted-foreground">Dados insuficientes para calcular CTR.</p>}
          </>
        )}
      </div>

      {benefit.area_mode !== "brasil" && metrics?.regions?.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">DESEMPENHO POR REGIÃO</p>
          <div className="space-y-2">
            {metrics.regions.map((r) => (
              <div key={r.uf} className="rounded-xl border border-border bg-card p-3 text-sm">
                <p className="font-medium">{r.uf.includes("|") ? r.uf.split("|")[1] : estadoNome(r.uf)}</p>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {r.audience ?? "—"}</span>
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {r.views}</span>
                  <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3" /> {r.clicks}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <Icon className="w-4 h-4 text-muted-foreground mb-1" />
      <p className="text-xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}