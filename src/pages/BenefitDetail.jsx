import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/api/client";
import { Image } from "@/components/ui/image";
import { Gift, MapPin, Calendar, ExternalLink, MessageCircle, Building2, Loader2, ArrowLeft, Info } from "lucide-react";
import { estadoNome } from "@/components/StatePicker";
import { formatDateOnlyBR } from "@/lib/timezone";

export default function BenefitDetail() {
  const { id } = useParams();
  const [benefit, setBenefit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const b = await api.entities.Benefit.get(id);
        setBenefit(b);
        // Registra visualização (deduplicada no backend)
        api.functions.invoke("benefitTrack", { benefit_id: id, action: "view" }).catch(() => {});
      } catch (e) {
        setError("Benefício não encontrado ou indisponível.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const trackAndOpen = (url) => {
    if (!url) return;
    api.functions.invoke("benefitTrack", { benefit_id: id, action: "click", link_url: url }).catch(() => {});
    setTimeout(() => window.open(url, "_blank", "noopener,noreferrer"), 200);
  };

  const handleSite = () => trackAndOpen(benefit.link_url);
  const handleWhats = () => trackAndOpen(benefit.whatsapp_link);
  const handleMap = () => {
    const url = benefit.map_link || (
      [benefit.address, benefit.city, benefit.state ? estadoNome(benefit.state) : null].filter(Boolean).join(", ")
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([benefit.address, benefit.city, benefit.state].filter(Boolean).join(", "))}`
        : null
    );
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 animate-spin text-muted-foreground" /></div>;
  if (error || !benefit) return (
    <div className="text-center py-16">
      <Gift className="w-12 h-12 mx-auto mb-2 text-muted-foreground opacity-40" />
      <p className="text-sm text-muted-foreground">{error || "Indisponível."}</p>
      <Link to="/beneficios" className="text-red-400 text-sm underline mt-2 inline-block">Voltar aos benefícios</Link>
    </div>
  );

  const loc = [benefit.address, benefit.city, benefit.state ? estadoNome(benefit.state) : null].filter(Boolean).join(", ");
  const hasLoc = loc || benefit.map_link;

  return (
    <div className="space-y-4">
      <Link to="/beneficios" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="w-4 h-4" /> Benefícios</Link>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {benefit.image_url ? (
          <div className="aspect-video w-full bg-muted">
            <Image src={benefit.image_url} alt={benefit.title} fittingType="fill" className="w-full h-full" />
          </div>
        ) : (
          <div className="aspect-video w-full bg-gradient-to-br from-red-500/15 via-muted to-muted flex items-center justify-center">
            <Gift className="w-16 h-16 text-red-400/50" />
          </div>
        )}
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Gift className="w-4 h-4 text-red-500" /> Benefício para entregadores
          </div>
          <h1 className="text-lg font-bold leading-tight">{benefit.title}</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1"><Building2 className="w-4 h-4" /> {benefit.company_name}</p>
          {benefit.description && <p className="text-sm whitespace-pre-line">{benefit.description}</p>}
          {benefit.extra_info && (
            <div className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground flex gap-2">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="whitespace-pre-line">{benefit.extra_info}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="w-4 h-4" />
            Válido de {formatDateOnlyBR(benefit.start_date)} até {formatDateOnlyBR(benefit.end_date)}
          </div>
          {hasLoc && (
            <div className="space-y-2">
              {loc && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-4 h-4" /> {loc}</p>}
              <button onClick={handleMap} className="h-9 px-3 rounded-xl border border-border text-xs font-medium hover:bg-muted">COMO CHEGAR</button>
            </div>
          )}
          <div className="flex flex-col gap-2 pt-1">
            {benefit.link_url && (
              <button onClick={handleSite} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-red-700">
                <ExternalLink className="w-4 h-4" /> VER SITE
              </button>
            )}
            {benefit.whatsapp_link && (
              <button onClick={handleWhats} className="w-full h-12 rounded-2xl bg-green-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-green-700">
                <MessageCircle className="w-4 h-4" /> WHATSAPP
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}