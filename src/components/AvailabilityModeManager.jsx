import React, { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import {
  AVAILABILITY_EVENT,
  acceptDisclosure,
  disclosureAccepted,
  isAvailabilityModeSupported,
  startAvailabilityMode,
  stopAvailabilityMode,
} from "@/lib/availabilityMode";

const isApproved = (u) =>
  u?.role === "admin" || u?.role === "lider_estadual" || u?.status_verificacao === "verificado";

/**
 * Liga ou desliga o "modo Disponível" conforme o botão "Disponível" da pessoa.
 * Na primeira vez, mostra a explicação exigida pela Google antes de usar a
 * localização com a tela apagada.
 */
export default function AvailabilityModeManager({ user }) {
  const [available, setAvailable] = useState(null);
  const [askOpen, setAskOpen] = useState(false);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    if (user) setAvailable(isApproved(user) && user.disponibilidade === true);
  }, [user?.id, user?.disponibilidade, user?.status_verificacao, user?.role]);

  useEffect(() => {
    const onChange = (e) => setAvailable(e.detail?.disponibilidade === true);
    window.addEventListener(AVAILABILITY_EVENT, onChange);
    return () => window.removeEventListener(AVAILABILITY_EVENT, onChange);
  }, []);

  useEffect(() => {
    if (!isAvailabilityModeSupported() || available === null) return;
    if (!available) {
      stopAvailabilityMode();
      return;
    }
    if (disclosureAccepted()) startAvailabilityMode();
    else if (!declined) setAskOpen(true);
  }, [available, declined]);

  if (!askOpen) return null;

  const accept = async () => {
    acceptDisclosure();
    setAskOpen(false);
    await startAvailabilityMode();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6 space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-green-500/15 flex items-center justify-center">
          <MapPin className="w-7 h-7 text-green-500" />
        </div>
        <h2 className="text-lg font-bold text-center">Modo Disponível</h2>
        <div className="text-sm text-muted-foreground space-y-2">
          <p>
            Para o SOS chegar a quem está perto de verdade, <b>enquanto você estiver "Disponível"</b> o
            SOS Entregador salva sua localização <b>a cada 3 minutos, mesmo com a tela apagada ou usando outro app</b>.
          </p>
          <p>Uma notificação fixa fica no celular enquanto isso acontece.</p>
          <p>
            Sua posição exata não é mostrada a outros entregadores, só durante um SOS. Para parar, é só
            desligar "Disponível" na tela inicial.
          </p>
        </div>
        <div className="space-y-2">
          <button onClick={accept} className="w-full h-12 rounded-2xl bg-green-600 text-white font-bold">
            Entendi, ativar
          </button>
          <button
            onClick={() => { setAskOpen(false); setDeclined(true); }}
            className="w-full h-11 rounded-2xl border border-border font-medium"
          >
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
