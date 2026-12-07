import React, { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";

const METRICS = [
  { id: "total", label: "Todos", color: "#3b82f6" },
  { id: "verificados", label: "Verificados", color: "#22c55e" },
  { id: "pendentes", label: "Pendentes", color: "#eab308" },
  { id: "ativos", label: "Ativos", color: "#f97316" },
];

const tooltipStyle = { background: "hsl(222 16% 12%)", border: "1px solid hsl(222 14% 22%)", borderRadius: 12, color: "#fff", fontSize: 12 };

export default function StatesChart({ users }) {
  const [metric, setMetric] = useState("total");
  const m = METRICS.find((x) => x.id === metric);

  const data = ESTADOS_LIST.map(([uf]) => {
    const inState = users.filter((u) => u.estado === uf);
    const value =
      metric === "total" ? inState.length :
      metric === "verificados" ? inState.filter((u) => u.status_verificacao === "verificado").length :
      metric === "pendentes" ? inState.filter((u) => u.status_verificacao === "pendente" || u.status_verificacao === "em_analise").length :
      inState.filter((u) => u.disponibilidade).length;
    return { uf, nome: estadoNome(uf), value };
  }).filter((d) => d.value > 0).sort((a, b) => b.value - a.value);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-medium text-sm">Usuários por estado</p>
        <div className="flex gap-1 overflow-x-auto">
          {METRICS.map((x) => (
            <button key={x.id} onClick={() => setMetric(x.id)} className={`flex-shrink-0 px-2.5 h-7 rounded-full text-xs font-medium ${metric === x.id ? "bg-red-600 text-white" : "border border-border text-muted-foreground"}`}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Dados insuficientes para este filtro.</p>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: -10, right: 8, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 14% 18%)" horizontal={false} />
              <XAxis type="number" tick={{ fill: "hsl(215 16% 65%)", fontSize: 11 }} />
              <YAxis type="category" dataKey="uf" width={32} tick={{ fill: "hsl(215 16% 75%)", fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(222 14% 16%)" }} formatter={(v) => [v.toLocaleString("pt-BR"), m.label]} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {data.map((d, i) => <Cell key={i} fill={m.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}