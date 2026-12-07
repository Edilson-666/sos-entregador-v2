import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Copy, Share2, Check, Loader2, Users } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

// Card de convite exibido após o envio da verificação. A mensagem (título,
// texto, link, ativo, datas) vem do banco via inviteMessageGet — configurável
// pelo Administrador Principal. Persiste até o admin alterar/desativar.
export default function InviteCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.functions.invoke("inviteMessageGet", {})
      .then((r) => setData(r?.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando convite...
      </div>
    );
  }
  if (!data || !data.active) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Link copiado!" });
    } catch {
      toast({ title: "Não foi possível copiar", description: "Selecione e copie manualmente." });
    }
  };

  const share = async () => {
    const text = `${data.titulo}\n\n${data.texto}\n\n${data.link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: data.titulo, text, url: data.link });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(text);
        toast({ title: "Mensagem copiada para compartilhar" });
      } catch {
        toast({ title: "Compartilhamento não suportado neste dispositivo" });
      }
    }
  };

  return (
    <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-yellow-500" />
        <p className="font-semibold">{data.titulo}</p>
      </div>
      {data.texto && <p className="text-sm text-muted-foreground whitespace-pre-line">{data.texto}</p>}
      <div>
        <p className="text-xs text-muted-foreground mb-1">Seu link de convite:</p>
        <div className="rounded-xl bg-background border border-border px-3 py-2 text-xs font-mono break-all select-all">{data.link}</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={copy} className="h-10 rounded-xl border border-border text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition">
          {copied ? <><Check className="w-4 h-4 text-green-500" /> Copiado</> : <><Copy className="w-4 h-4" /> Copiar link</>}
        </button>
        <button onClick={share} className="h-10 rounded-xl bg-red-600 text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition">
          <Share2 className="w-4 h-4" /> Compartilhar
        </button>
      </div>
    </div>
  );
}