// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { sendPush } from '../../_shared/pushSend.ts';
import { SOS_RADIUS_KM, SOS_RADIUS_EXTENDED_KM, SOS_RADIUS_TOLERANCE_KM, isLocationFresh } from '../../_shared/sosRadius.ts';

const GEO_TIMEOUT_MS = 2500;
// Raio do alarme: 2 km (+ folga do GPS). Se ninguém estiver nesse raio,
// vale o raio ampliado de 5 km (+ folga).
const NEAR_KM = SOS_RADIUS_KM + SOS_RADIUS_TOLERANCE_KM;
const MAX_KM = SOS_RADIUS_EXTENDED_KM + SOS_RADIUS_TOLERANCE_KM;

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatDistance(km) {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

async function resolveArea(emergency) {
  if (emergency?.bairro) return emergency.bairro;
  if (emergency?.latitude == null || emergency?.longitude == null) return null;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${emergency.latitude}&lon=${emergency.longitude}&format=json&zoom=14&addressdetails=1`;
    const geoReq = fetch(url, {
      headers: { "User-Agent": "SOS-Entregador/1.0 (emergency push notifications)" },
      signal: AbortSignal.timeout(GEO_TIMEOUT_MS),
    }).then((r) => (r.ok ? r.json() : null));
    const json = await Promise.race([geoReq, new Promise((res) => setTimeout(() => res(null), GEO_TIMEOUT_MS))]);
    const a = json?.address || {};
    return a.suburb || a.neighbourhood || a.city || a.town || a.village || null;
  } catch (e) {
    return null;
  }
}

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { emergency_id, tipo, emergency_url } = body || {};
    if (!emergency_id) return Response.json({ error: 'emergency_id obrigatório' }, { status: 400 });

    // Segurança: o alarme só sai para o SOS de quem chamou, uma única vez,
    // e só para quem foi cadastrado como ajudante e está perto do SOS.
    // A lista que o app manda é ignorada: quem recebe é decidido aqui.
    const svc = app.asServiceRole.entities;
    const emergency = await svc.EmergencyAlert.get(emergency_id).catch(() => null);
    if (!emergency) return Response.json({ error: 'Ocorrência não encontrada' }, { status: 404 });
    if (emergency.user_id !== user.id && user.role !== 'admin') {
      return Response.json({ error: 'Acesso negado' }, { status: 403 });
    }
    if (['resolvida', 'cancelada'].includes(emergency.status)) {
      return Response.json({ error: 'Ocorrência encerrada' }, { status: 400 });
    }
    if (emergency.latitude == null || emergency.longitude == null) {
      return Response.json({ error: 'Ocorrência sem localização' }, { status: 400 });
    }
    const jaEnviado = await svc.PushLog.filter({ emergency_id, push_type: 'sos' }, '-created_date', 1);
    if (jaEnviado.length) {
      return Response.json({ ok: true, already_sent: true, results: [] });
    }

    const responders = await svc.EmergencyResponder.filter({ emergency_id });
    const recipients = [];
    for (const r of responders) {
      if (!r.user_id || r.user_id === emergency.user_id) continue;
      if (recipients.some((x) => x.user_id === r.user_id)) continue;
      const u = await svc.User.get(r.user_id).catch(() => null);
      if (!u || u.bloqueado || u.suspenso || u.status_verificacao !== 'verificado') continue;
      if (u.latitude == null || u.longitude == null || !isLocationFresh(u)) continue;
      const km = haversineKm(emergency.latitude, emergency.longitude, u.latitude, u.longitude);
      if (km > MAX_KM) continue;
      recipients.push({ user_id: r.user_id, distance: km });
    }
    // Se tem gente dentro de 2 km, só eles recebem; senão, vale até 5 km.
    if (recipients.some((x) => x.distance <= NEAR_KM)) {
      recipients.splice(0, recipients.length, ...recipients.filter((x) => x.distance <= NEAR_KM));
    }
    if (!recipients.length) return Response.json({ ok: true, results: [] });

    const area = await resolveArea(emergency);

    // O ID precisa ser exatamente o mesmo canal criado no Android em nativePush.js.
    const base = {
      title: "🚨 SOS — Motoboy precisando de ajuda",
      tag: "sos-" + emergency_id,
      requireInteraction: true,
      renotify: true,
      silent: false,
      vibrate: [300, 150, 300, 150, 300, 150, 300],
      actions: [
        { action: "aceitar", title: "ACEITAR AJUDA" },
        { action: "ignorar", title: "IGNORAR" },
      ],
      data: {
        url: emergency_url || ("/emergencia/" + emergency_id + "/responder"),
        tipo: "sos",
        emergency_id,
        channel: "sos_emergency",
        priority: "high",
        // Toca como alarme no app Android, com tela de ACEITAR / RECUSAR.
        modo: "alarm",
      },
    };

    const buildPayload = (uid, device) => {
      const r = recipients.find((x) => x && x.user_id === uid) || {};
      const parts = [];
      if (tipo) parts.push(String(tipo));
      const dist = formatDistance(Number(r.distance));
      if (dist) parts.push(`~${dist} de você`);
      if (area) parts.push(String(area));
      return { ...base, body: parts.length ? parts.join(" • ") : "Um entregador perto de você precisa de ajuda." };
    };

    const results = await sendPush(app, {
      recipientIds: recipients.map((r) => r.user_id),
      payload: buildPayload,
      pushType: "sos",
      emergencyId: emergency_id,
      urgency: "high",
      logTitle: base.title,
    });
    return Response.json({ ok: true, area, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}