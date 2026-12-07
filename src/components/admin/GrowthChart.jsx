import React, { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { formatDayBR, formatMonthBR, brDaysAgoStart, brDayStart } from "@/lib/timezone";

const PERIODS = [
  { id: "7d", label: "7 dias", days: 7, bucket: "day" },
  { id: "30d", label: "30 dias", days: 30, bucket: "day" },
  { id: "3m", label: "3 meses", days: 90, bucket: "month" },
  { id: "6m", label: "6 meses", days: 180, bucket: "month" },
  { id: "12m", label: "12 meses", days: 365, bucket: "month" },
  { id: "all", label: "Todo o período", days: null, bucket: "month" },
];
const METRICS = [
  { id: "cadastros", label: "Novos cadastros", color: "#3b82f6" },
  { id: "verificados", label: "Novos verificados", color: "#22c55e" },
  { id: "ativos", label: "Usuários ativos", color: "#f97316" },
];
const tooltipStyle = { background: "hsl(222 16% 12%)", border: "1px solid hsl(222 14% 22%)", borderRadius: 12, color: "#fff", fontSize: 12 };

function keyOf(date, bucket) {
  // Rótulos no horário de Brasília
  return bucket === "day" ? formatDayBR(date) : formatMonthBR(date);
}

export default function GrowthChart({ users, verifications }) {
  const [period, setPeriod] = useState("30d");
  const [metric, setMetric] = useState("cadastros");
  const p = PERIODS.find((x) => x.id === period);
  const m = METRICS.find((x) => x.id === metric);

  const data = useMemo(() => {
    let source, dateField;
    if (metric === "cadastros") { source = users; dateField = "created_date"; }
    else if (metric === "verificados") { source = (verifications || []).filter((v) => v.status === "verificado"); dateField = "updated_date"; }
    else return null; // ativos: sem histórico

    // Períodos começam na meia-noite do horário de Brasília
    const start = p.days === null ? null : brDaysAgoStart(p.days);
    const filtered = source.filter((x) => x[dateField] && (!start || new Date(x[dateField]).getTime() >= start));
    if (filtered.length === 0) return [];

    // construir buckets sequenciais
    const buckets = [];
    if (p.bucket === "day") {
      const n = p.days || 30;
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date(brDaysAgoStart(i));
        buckets.push({ key: keyOf(d, "day"), value: 0 });
      }
    } else {
      const nMonths = p.days === null ? 24 : Math.ceil(p.days / 30);
      for (let i = nMonths - 1; i >= 0; i--) {
        const d = new Date(brDayStart() - i * 30 * 86400000);
        buckets.push({ key: keyOf(d, "month"), value: 0 });
      }
    }
    const map = {};
    buckets.forEach((b) => { map[b.key] = b; });
    filtered.forEach((x) => {
      const k = keyOf(x[dateField], p.bucket);
      if (map[k]) map[k].value += 1;
    });
    return buckets;
  }, [users, verifications, metric, period]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <p className="font-medium text-sm">Crescimento de usuários</p>
        <div className="flex gap-1 overflow-x-auto">
          {PERIODS.map((x) => (
            <button key={x.id} onClick={() => setPeriod(x.id)} className={`flex-shrink-0 px-2.5 h-7 rounded-full text-xs font-medium ${period === x.id ? "bg-red-600 text-white" : "border border-border text-muted-foreground"}`}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-1 mb-3">
        {METRICS.map((x) => (
          <button key={x.id} onClick={() => setMetric(x.id)} className={`flex-1 px-2 h-7 rounded-full text-xs font-medium ${metric === x.id ? "bg-red-600 text-white" : "border border-border text-muted-foreground"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {data === null ? (
        <p className="text-sm text-muted-foreground text-center py-8">Dados insuficientes: o histórico de usuários ativos não é registrado.</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Dados insuficientes para este período.</p>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: -16, right: 8, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 14% 18%)" />
              <XAxis dataKey="key" tick={{ fill: "hsl(215 16% 65%)", fontSize: 10 }} interval="preserveStartEnd" minTickGap={12} />
              <YAxis tick={{ fill: "hsl(215 16% 65%)", fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v.toLocaleString("pt-BR"), m.label]} />
              <Line type="monotone" dataKey="value" stroke={m.color} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}