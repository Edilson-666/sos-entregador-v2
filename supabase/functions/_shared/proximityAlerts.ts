// @ts-nocheck — código portado do app original (JavaScript sem tipos).
// Utilitários compartilhados dos alertas de proximidade (backend).
export const ALERT_EXPIRY_HOURS = 24;
export const ALERT_RADIOS_METERS = [500, 1000];

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Payload do push de alerta (visual amarelo, distinto do SOS vermelho).
export function buildAlertPushPayload(alertId) {
  return {
    title: "🟡 ALERTA — SOS ENTREGADOR",
    body: "Um entregador próximo enviou um alerta. Toque para ver.",
    tag: "alerta-" + alertId,
    requireInteraction: false,
    renotify: true,
    vibrate: [120, 80, 120, 80, 120],
    actions: [
      { action: "ver", title: "VER ALERTA" },
      { action: "ignorar", title: "IGNORAR" },
    ],
    data: { url: "/alerta-proximidade/" + alertId, tipo: "alerta", alert_id: alertId },
  };
}