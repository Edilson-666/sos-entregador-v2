import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import { CheckCircle, Loader2, CreditCard } from "lucide-react";
import { brDateString, brDayStart, formatDateOnlyBR } from "@/lib/timezone";

export default function Subscription() {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    const me = await api.auth.me();
    setUser(me);
    const subs = await api.entities.Subscription.filter({ user_id: me.id }, "-created_date");
    if (subs.length) setSubscription(subs[0]);
  };

  useEffect(() => { load(); }, []);

  // Simulação de pagamento — em produção, integrar com gateway (Stripe)
  const subscribe = async () => {
    setProcessing(true);
    try {
      // Datas da assinatura no horário de Brasília
      const startStr = brDateString();
      const endStr = brDateString(new Date(brDayStart() + 365 * 86400000));
      const sub = await api.entities.Subscription.create({
        user_id: user.id,
        user_name: user.nome_completo || user.full_name,
        status: "ativa",
        amount: 50,
        start_date: startStr,
        expiration_date: endStr,
        payment_id: "demo_" + Date.now(),
      });
      await api.entities.User.update(user.id, {
        status_assinatura: "ativa",
        assinatura_expira: endStr,
      });
      setSubscription(sub);
      setUser({ ...user, status_assinatura: "ativa" });
    } catch (e) {
      alert("Erro: " + e.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-red-600 to-red-800 text-white p-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-white/15 flex items-center justify-center mb-3">
          <span className="text-2xl font-black">SOS</span>
        </div>
        <h1 className="text-xl font-bold">PLANO SOS ENTREGADOR</h1>
        <p className="text-3xl font-bold mt-2">R$ 50<span className="text-base font-normal">/ano</span></p>
      </div>

      {subscription && (
        <div className="rounded-2xl border border-border p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Status da assinatura</p>
            <p className="text-xs text-muted-foreground">Vence em {formatDateOnlyBR(subscription.expiration_date)}</p>
          </div>
          <StatusBadge status={subscription.status} />
        </div>
      )}

      <div className="rounded-2xl border border-border p-5 space-y-3">
        <p className="font-medium">Benefícios inclusos:</p>
        {[
          "Sistema SOS de emergência",
          "Alertas para entregadores próximos (15 km)",
          "Recebimento de alertas de emergência",
          "Localização durante emergências",
          "Histórico de ocorrências",
          "Chat durante a ocorrência",
          "Recursos de segurança",
        ].map((b) => (
          <div key={b} className="flex items-center gap-2 text-sm">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" /> {b}
          </div>
        ))}
      </div>

      {user?.status_assinatura !== "ativa" ? (
        <div className="space-y-3">
          <button
            onClick={subscribe}
            disabled={processing}
            className="w-full h-14 rounded-2xl bg-red-600 text-white font-bold text-lg disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {processing ? <Loader2 className="w-5 h-5 animate-spin" /> : <CreditCard className="w-5 h-5" />}
            {processing ? "Processando..." : "Assinar agora — R$ 50/ano"}
          </button>
          <p className="text-xs text-center text-muted-foreground">
            Pagamento simulado (demo). Em produção, integração com gateway de pagamento (Stripe).
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-green-50 border border-green-200 p-4 text-center text-green-800 text-sm">
          <CheckCircle className="w-6 h-6 mx-auto mb-1" />
          Assinatura ativa. Você tem acesso a todos os recursos.
        </div>
      )}
    </div>
  );
}