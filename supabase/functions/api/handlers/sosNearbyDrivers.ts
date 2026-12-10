// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM } from '../../_shared/sosRadius.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    let body = {};
    try { body = await req.json(); } catch (_) {}
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    // Nunca procura além do alcance do SOS (também protege a localização de todos).
    const radius = Math.min(Number(body.radius) || SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM);
    const sosEligible = body.sos_eligible === true;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return Response.json({ error: 'Coordenadas inválidas' }, { status: 400 });
    }

    // Service role: bypasses User read restrictions; we return only minimal fields.
    const admin = app.asServiceRole;
    const users = await admin.entities.User.list("-updated_date", 500);
    const nearby = [];
    for (const u of users) {
      if (u.id === user.id) continue;
      if (u.status_verificacao !== "verificado") continue;
      if (u.latitude == null || u.longitude == null) continue;
      // Filtro de elegibilidade para acionamento de SOS (respondentes potenciais)
      if (sosEligible) {
        if (!u.disponibilidade || !u.receber_alertas) continue;
        if (u.bloqueado || u.suspenso) continue;
      }
      const d = haversineKm(lat, lng, u.latitude, u.longitude);
      if (d <= radius) {
        nearby.push({
          id: u.id,
          nome: u.nome_preferido || u.nome_completo || u.full_name || null,
          ...(sosEligible ? { foto: u.foto || null } : {}),
          latitude: u.latitude,
          longitude: u.longitude,
          distance: Math.round(d * 10) / 10,
        });
      }
    }
    nearby.sort((a, b) => a.distance - b.distance);
    return Response.json({ nearby });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}