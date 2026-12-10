// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { sendPush } from '../../_shared/pushSend.ts';

const GEO_TIMEOUT_MS = 2500;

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
    const { emergency_id, tipo, emergency_url, recipient_ids } = body || {};
    const recipients =
      Array.isArray(body?.recipients) && body.recipients.length
        ? body.recipients
        : Array.isArray(recipient_ids)
          ? recipient_ids.map((id) => ({ user_id: id }))
          : [];
    if (!emergency_id || !recipients.length) {
      return Response.json({ error: 'emergency_id e recipients sao obrigatorios' }, { status: 400 });
    }

    let emergency = null;
    try { emergency = await app.entities.EmergencyAlert.get(emergency_id); } catch (e) {}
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