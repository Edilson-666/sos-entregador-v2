import React, { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { ESTADOS_LIST } from "@/components/StatePicker";
import SheetSelect from "@/components/SheetSelect";
import { brDaysAgoStart } from "@/lib/timezone";

const TIPOS = ["Agressão", "Assalto", "Ameaça", "Perseguição", "Acidente", "Problema no local de entrega", "Emergência médica", "Outro"];
const PERIODS = [
  { id: "all", label: "Todo o período", days: null },
  { id: "7d", label: "7 dias", days: 7 },
  { id: "30d", label: "30 dias", days: 30 },
  { id: "3m", label: "3 meses", days: 90 },
];
const tooltipStyle = { background: "hsl(222 16% 12%)", border: "1px solid hsl(222 14% 22%)", borderRadius: 12, color: "#fff", fontSize: 12 };
const BARS = ["#ef4444", "#f97316", "#22c55e"];

export default function SosChart({ alerts, users }) {
  const [period, setPeriod] = useState("all");
  const [estado, setEstado] = useState("todos");
  const [tipo, setTipo] = useState("todos");

  const userEstado = useMemo(() => {
    const m = {};
    users.forEach((u) => { m[u.id] = u.estado; });
    return m;
  }, [users]);

  const filtered = useMemo(() => {
    // Períodos começam na meia-noite do horário de Brasília
    const days = PERIODS.find((p) => p.id === period).days;
    const start = days === null ? null : brDaysAgoStart(days);
    return alerts.filter((a) => {
      if (start && new Date(a.created_date).getTime() < start) return false;
      if (estado !== "todos" && userEstado[a.user_id] !== estado) return false;
      if (tipo !== "todos" && a.tipo !== tipo) return false;
      return true;
    });
  }, [alerts, period, estado, tipo, userEstado]);

  const byTipo = TIPOS.map((t) => ({ tipo: t, value: filtered.filter((a) => a.tipo === t).length })).filter((d) => d.value > 0);
  const counts = {
    acionados: filtered.length,
    ativos: filtered.filter((a) => !["resolvida", "cancelada"].includes(a.status)).length,
    encerrados: filtered.filter((a) => ["resolvida", "cancelada"].includes(a.status)).length,
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="font-medium text-sm mb-3">Atividade SOS</p>
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-center">
          <p className="text-xl font-bold text-red-400">{counts.acionados}</p>
          <p className="text-xs text-muted-foreground">Acionados</p>
        </div>
        <div className="rounded-xl bg-orange-500/10 border border-orange-500/20 p-3 text-center">
          <p className="text-xl font-bold text-orange-400">{counts.ativos}</p>
          <p className="text-xs text-muted-foreground">Ativos</p>
        </div>
        <div className="rounded-xl bg-green-500/10 border border-green-500/20 p-3 text-center">
          <p className="text-xl font-bold text-green-400">{counts.encerrados}</p>
          <p className="text-xs text-muted-foreground">Encerrados</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-3">
        <SheetSelect
          value={period}
          onChange={setPeriod}
          options={PERIODS.map((p) => ({ value: p.id, label: p.label }))}
          buttonClassName="h-9 rounded-xl"
          title="Período"
        />
        <SheetSelect
          value={estado}
          onChange={setEstado}
          options={[{ value: "todos", label: "Todos os estados" }, ...ESTADOS_LIST.map(([uf, nome]) => ({ value: uf, label: nome }))]}
          buttonClassName="h-9 rounded-xl"
          title="Estado"
        />
        <SheetSelect
          value={tipo}
          onChange={setTipo}
          options={[{ value: "todos", label: "Todos os tipos" }, ...TIPOS.map((t) => ({ value: t, label: t }))]}
          buttonClassName="h-9 rounded-xl"
          title="Tipo de ocorrência"
        />
      </div>
      {byTipo.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Dados insuficientes para este filtro.</p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byTipo} layout="vertical" margin={{ left: 8, right: 8, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 14% 18%)" horizontal={false} />
              <XAxis type="number" tick={{ fill: "hsl(215 16% 65%)", fontSize: 11 }} allowDecimals={false} />
              <YAxis type="category" dataKey="tipo" width={120} tick={{ fill: "hsl(215 16% 75%)", fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(222 14% 16%)" }} formatter={(v) => [v, "Ocorrências"]} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {byTipo.map((_, i) => <Cell key={i} fill={BARS[i % BARS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}