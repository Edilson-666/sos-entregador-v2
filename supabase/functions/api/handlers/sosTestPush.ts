// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { sendPush } from '../../_shared/pushSend.ts';

// Haversine (igual ao frontend) para modo raio de teste.
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Teste do alerta SOS. NÃO cria ocorrência real nem afeta estatísticas.
// Apenas envia um push de teste (web/nativo) e registra no PushLog.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores' }, { status: 403 });
    }
    const body = await req.json();
    const { user_id, test_lat, test_lng, test_radius, sound, vibration } = body || {};

    let recipientIds = [];
    let raioInfo = null;

    if (typeof test_lat === 'number' && typeof test_lng === 'number' && typeof test_radius === 'number') {
      // Modo raio: entregadores verificados, que recebem alertas, próximos ao ponto de teste.
      const candidates = await app.asServiceRole.entities.User.list('-updated_date', 500);
      recipientIds = candidates
        .filter((u) =>
          u.id !== user.id &&
          u.status_verificacao === 'verificado' &&
          u.receber_alertas &&
          !u.bloqueado &&
          !u.suspenso &&
          typeof u.latitude === 'number' &&
          typeof u.longitude === 'number' &&
          haversineKm(test_lat, test_lng, u.latitude, u.longitude) <= test_radius
        )
        .map((u) => u.id);
      raioInfo = { centro: [test_lat, test_lng], raio_km: test_radius, encontrados: recipientIds.length };
    } else if (user_id) {
      recipientIds = [user_id];
    }

    if (!recipientIds.length) {
      return Response.json({ error: 'Nenhum destinatário elegível encontrado (verifique verificação, alertas ativos e dispositivos push).' }, { status: 400 });
    }

    const usarSom = sound !== false;
    const usarVib = vibration !== false;

    const payload = {
      title: '🧪 TESTE — SOS ENTREGADOR',
      body: 'Este é um alerta de teste. Nenhuma emergência real foi registrada.',
      tag: 'sos-test',
      renotify: true,
      requireInteraction: true,
      vibrate: usarVib ? [300, 150, 300, 150, 300, 150, 300] : false,
      actions: [
        { action: 'aceitar_teste', title: 'TESTAR ACEITAR AJUDA' },
        { action: 'fechar', title: 'FECHAR' },
      ],
      // Com som ligado, testa o alarme de SOS (toca como despertador, com
      // ACEITAR / RECUSAR); sem som, manda uma notificação comum silenciosa.
      data: usarSom
        ? { url: '/config', tipo: 'test', modo: 'alarm' }
        : { url: '/config', tipo: 'test', sound: 'false', vibration: usarVib ? 'true' : 'false', channel: 'sos_emergency_silent' },
      sound: usarSom,
    };

    const results = await sendPush(app, { recipientIds, payload, pushType: 'admin_test', urgency: 'high' });
    const anyOk = results.some((r) => r.ok);
    return Response.json({ ok: anyOk, recipients: recipientIds.length, raio: raioInfo, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}