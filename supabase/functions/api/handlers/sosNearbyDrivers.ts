// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM, isLocationFresh } from '../../_shared/sosRadius.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Entregadores perto. Dois jeitos de chamar:
//  - Tela inicial (sem sos_eligible): devolve só a DISTÂNCIA de cada um, para
//    contar quantos estão perto. Nunca a posição exata, nem nome, nem id.
//  - SOS (sos_eligible: true): só para quem acabou de criar um SOS. Usa a
//    posição do próprio SOS (não a que o app manda) e devolve id, nome, foto e
//    distância de quem vai receber o alarme.
// Localização com mais de 3 horas é ignorada (a pessoa pode já ter ido embora).
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    let body = {};
    try { body = await req.json(); } catch (_) {}
    const sosEligible = body.sos_eligible === true;
    // Nunca procura além do alcance ampliado do SOS.
    const radius = Math.min(Number(body.radius) || SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM);
    const svc = app.asServiceRole.entities;

    let lat = Number(body.lat);
    let lng = Number(body.lng);
    if (sosEligible) {
      // O SOS informado, ou o último SOS da pessoa (versões antigas do app não mandam o id).
      let emergency = null;
      if (body.emergency_id) {
        emergency = await svc.EmergencyAlert.get(body.emergency_id).catch(() => null);
      } else {
        emergency = (await svc.EmergencyAlert.filter({ user_id: user.id }, '-created_date', 1))[0] || null;
      }
      const recente = emergency && Date.now() - new Date(emergency.created_date).getTime() <= 10 * 60 * 1000;
      if (!emergency || emergency.user_id !== user.id || !recente || ['resolvida', 'cancelada'].includes(emergency.status)) {
        return Response.json({ error: 'Nenhum SOS ativo seu para buscar ajuda.' }, { status: 403 });
      }
      lat = Number(emergency.latitude);
      lng = Number(emergency.longitude);
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return Response.json({ error: 'Coordenadas inválidas' }, { status: 400 });
    }

    const users = await svc.User.list("-updated_date", 500);
    const nearby = [];
    for (const u of users) {
      if (u.id === user.id) continue;
      if (u.status_verificacao !== "verificado") continue;
      if (u.latitude == null || u.longitude == null) continue;
      if (!isLocationFresh(u)) continue;
      if (u.bloqueado || u.suspenso) continue;
      // Para o SOS: só quem está disponível e quer receber alertas.
      if (sosEligible && (!u.disponibilidade || !u.receber_alertas)) continue;
      const d = haversineKm(lat, lng, u.latitude, u.longitude);
      if (d > radius) continue;
      const distance = Math.round(d * 10) / 10;
      nearby.push(sosEligible
        ? { id: u.id, nome: u.nome_preferido || u.nome_completo || u.full_name || null, foto: u.foto || null, distance }
        : { distance });
    }
    nearby.sort((a, b) => a.distance - b.distance);
    return Response.json({ nearby });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
