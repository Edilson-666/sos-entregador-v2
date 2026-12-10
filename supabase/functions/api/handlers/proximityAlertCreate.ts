// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { sendPush } from '../../_shared/pushSend.ts';
import { ALERT_EXPIRY_HOURS, ALERT_RADIOS_METERS, haversineMeters, buildAlertPushPayload } from '../../_shared/proximityAlerts.ts';
import { isLocationFresh } from '../../_shared/sosRadius.ts';

// Cria um alerta de proximidade do usuário, encontra entregadores verificados e
// elegíveis dentro do raio escolhido (500m ou 1km), registra destinatários,
// envia push (amarelo) e devolve o resumo. Toda a lógica de raio/destinatários
// é validada no backend — o cliente não pode forjar alcance ou localização.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    if (user.bloqueado) return Response.json({ error: 'Usuário bloqueado.' }, { status: 403 });
    if (user.suspenso) return Response.json({ error: 'Usuário suspenso.' }, { status: 403 });
    // Limite: 1 alerta a cada 10 minutos por pessoa (evita encher os outros de notificações).
    if (user.role !== 'admin') {
      const ultimo = (await app.asServiceRole.entities.ProximityAlert.filter({ user_id: user.id }, '-created_date', 1))[0];
      if (ultimo && Date.now() - new Date(ultimo.created_date).getTime() < 10 * 60 * 1000) {
        return Response.json({ error: 'Você já enviou um alerta há menos de 10 minutos. Espere um pouco para enviar outro.' }, { status: 429 });
      }
    }

    const body = await req.json();
    const { message, audio_url, latitude, longitude, radius_meters } = body || {};
    if (latitude == null || longitude == null || isNaN(Number(latitude)) || isNaN(Number(longitude))) {
      return Response.json({ error: 'Localização inválida.' }, { status: 400 });
    }
    if (!ALERT_RADIOS_METERS.includes(Number(radius_meters))) {
      return Response.json({ error: 'Raio inválido.' }, { status: 400 });
    }
    const msg = (message || '').trim();
    const hasAudio = !!audio_url;
    if (!msg && !hasAudio) return Response.json({ error: 'Envie um texto ou áudio.' }, { status: 400 });
    if (msg.length > 1000) return Response.json({ error: 'Texto muito longo (máx 1000 caracteres).' }, { status: 400 });

    const lat = Number(latitude);
    const lng = Number(longitude);
    const radius = Number(radius_meters);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ALERT_EXPIRY_HOURS * 3600000).toISOString();

    const alert = await app.asServiceRole.entities.ProximityAlert.create({
      user_id: user.id,
      user_name: user.nome_preferido || user.nome_completo || user.full_name || 'Entregador',
      user_foto: user.foto || null,
      user_verificado: user.status_verificacao === 'verificado',
      message: msg,
      audio_url: hasAudio ? audio_url : null,
      has_audio: hasAudio,
      latitude: lat,
      longitude: lng,
      radius_meters: radius,
      estado: user.estado || null,
      cidade: user.cidade || null,
      status: 'ativo',
      recipients_count: 0,
      views_count: 0,
      likes_count: 0,
      thanks_count: 0,
      expires_at: expiresAt,
      removed_by_admin: false,
    });

    // Busca entregadores elegíveis dentro do raio
    const candidates = await app.asServiceRole.entities.User.list("-updated_date", 500);
    const nearby = [];
    for (const u of candidates) {
      if (u.id === user.id) continue;
      if (u.bloqueado || u.suspenso) continue;
      if (u.status_verificacao !== 'verificado') continue;
      if (u.receber_alertas === false) continue;
      if (u.receber_alertas_proximidade === false) continue;
      if (u.latitude == null || u.longitude == null || !isLocationFresh(u)) continue;
      const dist = haversineMeters(lat, lng, u.latitude, u.longitude);
      if (dist <= radius) nearby.push({ id: u.id, distance: dist });
    }
    nearby.sort((a, b) => a.distance - b.distance);

    if (nearby.length > 0) {
      await app.asServiceRole.entities.ProximityAlertRecipient.bulkCreate(
        nearby.map((n) => ({ alert_id: alert.id, user_id: n.id, distance: Math.round(n.distance), read: false }))
      );
      try {
        await sendPush(app, {
          recipientIds: nearby.map((n) => n.id),
          payload: buildAlertPushPayload(alert.id),
          pushType: 'alerta',
          alertId: alert.id,
          log: false,
        });
      } catch (e) {}
    }

    await app.asServiceRole.entities.ProximityAlert.update(alert.id, { recipients_count: nearby.length });
    return Response.json({ id: alert.id, recipients_count: nearby.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}