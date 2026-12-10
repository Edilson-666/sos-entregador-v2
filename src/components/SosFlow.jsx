import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { EMERGENCY_CATEGORIES, SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM } from "@/lib/geo";
import { Loader2, X, AlertTriangle } from "lucide-react";

export default function SosFlow({ user, coords, onClose }) {
  const [step, setStep] = useState("confirm"); // confirm | category | sending | error
  const [errorMsg, setErrorMsg] = useState("");
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();

  const triggerSOS = async () => {
    setStep("sending");
    const lat = coords?.latitude;
    const lng = coords?.longitude;

    // 1. Criar a ocorrência (o banco recusa mais de 1 SOS a cada 5 minutos)
    let alert;
    try {
      alert = await api.entities.EmergencyAlert.create({
        user_id: user.id,
        user_name: user.nome_preferido || user.nome_completo || user.full_name,
        user_foto: user.foto,
        tipo: selected,
        latitude: lat,
        longitude: lng,
        status: "procurando",
      });
    } catch (e) {
      setErrorMsg(e?.message || "Não foi possível enviar o SOS. Verifique sua internet e tente de novo.");
      setStep("error");
      return;
    }

    // 2. Buscar entregadores verificados, disponíveis, com alertas ativos, dentro do alcance do SOS (SOS_RADIUS_KM)
    // (busca feita no backend — a listagem de usuários não é permitida no app)
    let nearby = [];
    if (lat != null && lng != null) {
      try {
        const r = await api.functions.invoke("sosNearbyDrivers", { lat, lng, radius: SOS_RADIUS_KM, sos_eligible: true, emergency_id: alert.id });
        nearby = r?.data?.nearby || [];
        // Ninguém perto? Amplia a busca.
        if (nearby.length === 0) {
          const r2 = await api.functions.invoke("sosNearbyDrivers", { lat, lng, radius: SOS_RADIUS_EXTENDED_KM, sos_eligible: true, emergency_id: alert.id });
          nearby = r2?.data?.nearby || [];
        }
      } catch (e) {
        console.error("[SOS] Falha ao buscar entregadores próximos:", e);
      }
    }

    // 3. Criar registros de respondente + notificações
    if (nearby.length > 0) {
      await api.entities.EmergencyResponder.bulkCreate(
        nearby.map((n) => ({
          emergency_id: alert.id,
          user_id: n.id,
          user_name: n.nome,
          user_foto: n.foto,
          distance: n.distance,
          status: "notificado",
        }))
      );
      await api.entities.Notification.bulkCreate(
        nearby.map((n) => ({
          user_id: n.id,
          type: "sos_proximo",
          title: "🆘 EMERGÊNCIA DE ENTREGADOR",
          body: `Um entregador próximo está pedindo ajuda: ${selected}.`,
          emergency_id: alert.id,
          read: false,
        }))
      );
    }

    // 4. Atualizar status da ocorrência
    await api.entities.EmergencyAlert.update(alert.id, {
      status: "notificados",
      notificados_count: nearby.length,
    });

    // 4b. Enviar push real de emergência para os entregadores próximos (backend)
    if (nearby.length > 0) {
      try {
        const pushResult = await api.functions.invoke("sosNotifyNearby", {
          emergency_id: alert.id,
          recipients: nearby.map((n) => ({ user_id: n.id, distance: n.distance })),
          tipo: selected,
          emergency_url: `/emergencia/${alert.id}/responder`,
        });
        console.info("[SOS] Resultado do push:", pushResult?.data || pushResult);
      } catch (e) {
        // O SOS continua ativo mesmo se o push falhar, mas o erro fica registrado no console.
        console.error("[SOS] Falha ao enviar push de emergência:", e);
      }
    }

    // 4c. Avisar o Administrador Principal por e-mail (backend). Nunca bloqueia o SOS.
    try {
      await api.functions.invoke("sosAdminNotify", { emergency_id: alert.id });
    } catch (e) {
      console.error("[SOS] Falha ao avisar administrador:", e);
    }

    // 5. Ir para a tela de emergência ativa
    navigate(`/emergencia/${alert.id}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold">SOS Entregador</h2>
          {step !== "sending" && step !== "error" && (
            <button onClick={onClose} className="p-2 rounded-full hover:bg-muted">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {step === "confirm" && (
          <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/15 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-lg font-semibold mb-2">Você está em uma situação de emergência?</p>
            <p className="text-sm text-muted-foreground mb-6">
              O SOS será enviado para entregadores próximos. Em risco de vida imediato, ligue também para 190 (Polícia) ou 192 (SAMU).
            </p>
            <div className="space-y-3">
              <button
                onClick={() => setStep("category")}
                className="w-full h-14 rounded-2xl bg-red-600 text-white font-bold text-lg hover:bg-red-700 transition"
              >
                SIM, PEDIR AJUDA
              </button>
              <button
                onClick={onClose}
                className="w-full h-12 rounded-2xl border border-border font-medium hover:bg-muted"
              >
                CANCELAR
              </button>
            </div>
          </div>
        )}

        {step === "category" && (
          <div>
            <p className="text-sm text-muted-foreground mb-4">Qual o tipo de emergência?</p>
            <div className="grid grid-cols-2 gap-3">
              {EMERGENCY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelected(cat.id)}
                  className={`p-4 rounded-2xl border-2 text-left transition ${
                    selected === cat.id ? "border-red-600 bg-red-600/15" : "border-border hover:border-red-500/40"
                  }`}
                >
                  <div className="text-2xl mb-1">{cat.emoji}</div>
                  <div className="text-sm font-medium">{cat.label}</div>
                </button>
              ))}
            </div>
            <button
              onClick={triggerSOS}
              disabled={!selected}
              className="w-full h-14 mt-6 rounded-2xl bg-red-600 text-white font-bold text-lg disabled:opacity-40 hover:bg-red-700 transition"
            >
              ENVIAR ALERTA
            </button>
          </div>
        )}

        {step === "error" && (
          <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/15 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-lg font-semibold mb-2">O SOS não foi enviado</p>
            <p className="text-sm text-muted-foreground mb-6">{errorMsg}</p>
            <div className="space-y-3">
              <a href="tel:190" className="w-full h-14 rounded-2xl bg-red-600 text-white font-bold text-lg flex items-center justify-center">
                LIGAR 190 (POLÍCIA)
              </a>
              <a href="tel:192" className="w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center">
                Ligar 192 (SAMU)
              </a>
              <button onClick={onClose} className="w-full h-12 rounded-2xl border border-border font-medium hover:bg-muted">
                Fechar
              </button>
            </div>
          </div>
        )}

        {step === "sending" && (
          <div className="text-center py-10">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-red-600 mb-4" />
            <p className="text-lg font-semibold mb-1">Enviando alerta para entregadores próximos...</p>
            <p className="text-sm text-muted-foreground">Mantenha a calma. Ajuda está a caminho.</p>
          </div>
        )}
      </div>
    </div>
  );
}
