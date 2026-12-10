// Cálculo de distância geográfica (fórmula de Haversine) e utilitários de raio

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // raio da Terra em km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

// Alcance do SOS: só entregadores até esta distância recebem o alarme.
// Se mudar, mude também SOS_RADIUS_KM no servidor (_shared/sosRadius.ts).
export const SOS_RADIUS_KM = 2;
// Se ninguém estiver dentro de SOS_RADIUS_KM, o SOS procura até esta distância.
export const SOS_RADIUS_EXTENDED_KM = 5;

// Conta usuários perto: até 1 km e até o alcance do SOS (os dois incluem os mais perto).
export function countByDistance(users, originLat, originLng) {
  const buckets = { ate1: 0, alcance: 0 };
  users.forEach((u) => {
    if (u.latitude == null || u.longitude == null) return;
    const d = haversineKm(originLat, originLng, u.latitude, u.longitude);
    if (d <= 1) buckets.ate1++;
    if (d <= SOS_RADIUS_KM) buckets.alcance++;
  });
  return buckets;
}

// Filtra usuários dentro do raio (km), ordenados por proximidade
export function findNearby(users, lat, lng, radiusKm = 15) {
  return users
    .map((u) => ({
      ...u,
      distance: u.latitude != null ? haversineKm(lat, lng, u.latitude, u.longitude) : null,
    }))
    .filter((u) => u.distance != null && u.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}

export const EMERGENCY_CATEGORIES = [
  { id: "Agressão", emoji: "🥊", label: "Agressão" },
  { id: "Assalto", emoji: "🔫", label: "Assalto" },
  { id: "Ameaça", emoji: "⚠️", label: "Ameaça" },
  { id: "Perseguição", emoji: "🚨", label: "Perseguição" },
  { id: "Acidente", emoji: "🏍️", label: "Acidente" },
  { id: "Problema no local de entrega", emoji: "🏠", label: "Problema no local" },
  { id: "Emergência médica", emoji: "❤️", label: "Emergência médica" },
  { id: "Outro", emoji: "🔴", label: "Outro" },
];

export const STATUS_LABELS = {
  sos_acionado: "SOS acionado",
  procurando: "Procurando entregadores",
  notificados: "Entregadores notificados",
  ajuda_caminho: "Ajuda a caminho",
  ajuda_chegou: "Ajuda chegou",
  resolvida: "Ocorrência resolvida",
  cancelada: "Ocorrência cancelada",
  oficial: "Encaminhada para emergência oficial",
};