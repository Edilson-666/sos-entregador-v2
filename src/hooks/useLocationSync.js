import { useEffect } from "react";
import { api } from "@/api/client";

// De quanto em quanto tempo salvar a posição enquanto o app está aberto.
const INTERVAL_MS = 3 * 60 * 1000;

const isApproved = (u) =>
  u?.role === "admin" || u?.role === "lider_estadual" || u?.status_verificacao === "verificado";

/**
 * Mantém a localização do entregador em dia: salva ao abrir o app, ao voltar
 * para ele e a cada 3 minutos enquanto ele está na tela. Sem isso, o SOS
 * (alcance de 2 km) chegaria a quem já foi embora. Só com o app aberto:
 * o app não usa localização em segundo plano.
 */
export function useLocationSync(user) {
  const userId = isApproved(user) ? user.id : null;

  useEffect(() => {
    if (!userId || !navigator.geolocation) return undefined;
    let timer = null;
    let busy = false;

    const save = () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          api.entities.User.update(userId, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            localizacao_atualizada: new Date().toISOString(),
          }).catch(() => {}).finally(() => { busy = false; });
        },
        () => { busy = false; },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
      );
    };

    const onVisibility = () => { if (document.visibilityState === "visible") save(); };

    save();
    timer = setInterval(save, INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId]);
}
