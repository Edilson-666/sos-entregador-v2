import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/api/client";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { Gift, MapPin, Calendar, ChevronRight, Loader2, Building2 } from "lucide-react";
import { estadoNome } from "@/components/StatePicker";
import PullToRefresh from "@/components/PullToRefresh";
import { formatDateOnlyBR } from "@/lib/timezone";

export default function Benefits() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    return api.functions.invoke("benefitList", {})
      .then((r) => setData(r.data))
      .catch(() => setError("Não foi possível carregar os benefícios."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    // Atualização automática: novo benefício publicado enquanto o usuário está na tela.
    const unsub = api.entities.Benefit.subscribe((event) => {
      if (event?.type === "create" || event?.type === "update") load();
    });
    return unsub;
  }, [load]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-muted-foreground" /></div>;

  const benefits = data?.benefits || [];

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Gift className="w-5 h-5 text-red-500" />
        <h1 className="text-xl font-bold">Benefícios</h1>
      </div>
      <p className="text-sm text-muted-foreground">Ofertas, descontos e oportunidades exclusivas para entregadores.</p>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {benefits.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Gift className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum benefício disponível no momento.</p>
          <p className="text-xs mt-1">Volte mais tarde — novas ofertas aparecem aqui.</p>
        </div>
      )}

      <div className="space-y-3">
        {benefits.map((b) => {
          const loc = [b.city, b.state && b.state !== b.city ? estadoNome(b.state) : null].filter(Boolean).join(" - ");
          return (
            <Link key={b.id} to={`/beneficio/${b.id}`} className="block rounded-2xl border border-border bg-card overflow-hidden hover:border-red-500/40 transition-colors">
              {b.image_url ? (
                <div className="aspect-video w-full bg-muted">
                  <Image src={b.image_url} alt={b.title} fittingType="fill" className="w-full h-full" />
                </div>
              ) : (
                <div className="aspect-video w-full bg-gradient-to-br from-red-500/15 via-muted to-muted flex items-center justify-center">
                  <Gift className="w-12 h-12 text-red-400/50" />
                </div>
              )}
              <div className="p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm leading-tight">{b.title}</p>
                  {!b.viewed && <span className="text-xs px-1.5 py-0.5 rounded-full bg-red-600 text-white flex-shrink-0 font-bold animate-benefit-pulse">NOVO</span>}
                </div>
                {b.description && <p className="text-xs text-muted-foreground line-clamp-2">{b.description}</p>}
                {b.company_name && <p className="text-xs text-muted-foreground flex items-center gap-1"><Building2 className="w-3 h-3" /> {b.company_name}</p>}
                {loc && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3 flex-shrink-0" /> {loc}</p>}
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3 flex-shrink-0" /> Válido até {formatDateOnlyBR(b.end_date)}</p>
                <div className="pt-1 flex items-center justify-end text-red-400 text-xs font-medium">VER BENEFÍCIO <ChevronRight className="w-4 h-4" /></div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
    </PullToRefresh>
  );
}