// Geocodificação reversa e roteamento via serviços gratuitos OpenStreetMap (Nominatim + OSRM)

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";
const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

/**
 * Converte coordenadas (lat, lng) em endereço legível.
 * @returns { display_name, short_address, bairro, cidade }
 */
export async function reverseGeocode(lat, lng) {
  if (lat == null || lng == null) return null;
  try {
    const res = await fetch(
      `${NOMINATIM_URL}?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { "Accept-Language": "pt-BR" } }
    );
    const data = await res.json();
    const a = data.address || {};
    const rua = [a.road, a.pedestrian, a.path, a.neighbourhood].filter(Boolean)[0] || "";
    const numero = a.house_number || "";
    const short = [rua, numero && `${numero}`].filter(Boolean).join(", ") || (data.display_name || "").split(",")[0] || "";
    const bairro = a.suburb || a.neighbourhood || a.quarter || a.city_district || "";
    const cidade = a.city || a.town || a.village || a.municipality || a.county || "";
    return {
      display_name: data.display_name || "",
      short_address: short,
      bairro,
      cidade,
    };
  } catch {
    return null;
  }
}

/**
 * Calcula a rota por estrada entre dois pontos usando OSRM.
 * @returns { coordinates: [[lat,lng]...], distance: metros, duration: segundos }
 */
export async function getRoute(fromLat, fromLng, toLat, toLng) {
  if (fromLat == null || toLat == null) return null;
  try {
    const res = await fetch(
      `${OSRM_URL}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=false`
    );
    const data = await res.json();
    if (data.routes && data.routes.length) {
      const route = data.routes[0];
      const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      return { coordinates: coords, distance: route.distance, duration: route.duration };
    }
    return null;
  } catch {
    return null;
  }
}

export function formatDuration(seconds) {
  if (seconds == null) return "—";
  const min = Math.round(seconds / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return `${h}h ${rest}min`;
}

export function formatRouteDistance(meters) {
  if (meters == null) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}