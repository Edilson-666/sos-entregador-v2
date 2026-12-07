import React from "react";
import { cn } from "@/lib/utils";

export default function StatCard({ icon: Icon, label, value, color = "text-foreground", sub }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <Icon className={cn("w-5 h-5", color)} />
      </div>
      <p className="text-2xl font-bold mt-2">{value?.toLocaleString?.("pt-BR") ?? value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}