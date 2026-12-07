// @ts-nocheck — código portado do app original (JavaScript sem tipos).
// Shared, privacy-safe logic for regional alerts.
// Runs SERVER-SIDE only — the leader never receives individual user records;
// only the count is returned to the client.

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Authorization: can this leader send to the given target estado?
// estado === "TODOS" means a nationwide broadcast.
export function canLeaderSendTo(user, estado) {
  if (!estado) return false;
  if (estado === "TODOS") return !!user.lider_todos_estados;
  if (user.lider_todos_estados) return true;
  const states = Array.isArray(user.lider_estados) ? user.lider_estados : [];
  if (states.includes(estado)) return true;
  // back-compat: single-state leaders
  if (user.lider_estado && user.lider_estado === estado) return true;
  return false;
}

// Returns the list of eligible recipient users (server-side only).
// The leader only ever sees the .length of this list.
export async function getEligibleUsers(app, opts) {
  const { estado, cidade, area_mode, raio_km, center_lat, center_lng } = opts || {};
  const users = await app.asServiceRole.entities.User.list("-updated_date", 500);
  return users.filter((u) => {
    if (u.receber_alertas_regionais === false) return false;
    if (u.bloqueado || u.suspenso) return false;
    // Nationwide broadcast
    if (area_mode === "brasil" || estado === "TODOS") return true;
    // State scope
    if (!estado || u.estado !== estado) return false;
    // City scope
    if (area_mode === "cidade" && cidade && u.cidade !== cidade) return false;
    // Radius scope (around a geocoded center)
    if (area_mode === "raio" && center_lat != null && center_lng != null) {
      if (u.latitude == null || u.longitude == null) return false;
      if (haversineKm(center_lat, center_lng, u.latitude, u.longitude) > (raio_km || 10)) return false;
    }
    return true;
  });
}