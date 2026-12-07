// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { getEligibleUsers, canLeaderSendTo } from '../../_shared/regionalAlerts.ts';
import { sendPush } from '../../_shared/pushSend.ts';

const DAILY_LIMIT = 10;

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'lider_estadual' || !user.lider_ativo) {
      return Response.json({ error: 'Apenas líderes estaduais ativos podem enviar alertas' }, { status: 403 });
    }
    const body = await req.json();
    const { area_mode, estado, cidade, cep, raio_km, center_lat, center_lng, tipo, titulo, descricao, data_evento, horario, local } = body;
    if (!titulo || !tipo) return Response.json({ error: 'Título e tipo são obrigatórios' }, { status: 400 });

    const targetEstado = area_mode === 'brasil' ? 'TODOS' : estado;
    if (!targetEstado) return Response.json({ error: 'Selecione a área do alerta' }, { status: 400 });
    if (!canLeaderSendTo(user, targetEstado)) {
      const nome = targetEstado === 'TODOS' ? 'todo o Brasil' : targetEstado;
      return Response.json({ error: '🚫 Você não possui autorização para enviar alertas para ' + nome + '.' }, { status: 403 });
    }

    // Proteção contra abuso: limite de DAILY_LIMIT alertas nas últimas 24h
    const recent = await app.asServiceRole.entities.RegionalAlert.filter({ leader_id: user.id }, "-created_date", 50);
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const recentCount = recent.filter((a) => new Date(a.created_date).getTime() > cutoff).length;
    if (recentCount >= DAILY_LIMIT) {
      return Response.json({ error: 'Limite de ' + DAILY_LIMIT + ' alertas por dia atingido. Contate o administrador.' }, { status: 429 });
    }

    const eligible = await getEligibleUsers(app, { estado: targetEstado, cidade: cidade || null, area_mode, raio_km, center_lat, center_lng });

    const alert = await app.asServiceRole.entities.RegionalAlert.create({
      leader_id: user.id,
      leader_name: user.nome_completo || user.full_name,
      estado: targetEstado,
      cidade: cidade || null,
      cep: cep || null,
      raio_km: raio_km || 10,
      center_lat: center_lat || null,
      center_lng: center_lng || null,
      area_mode: area_mode || (cidade ? 'cidade' : 'estado'),
      tipo,
      titulo,
      descricao: descricao || null,
      data_evento: data_evento || null,
      horario: horario || null,
      local: local || null,
      destinatarios_estimados: eligible.length,
    });

    if (eligible.length > 0) {
      await app.asServiceRole.entities.Notification.bulkCreate(
        eligible.map((u) => ({
          user_id: u.id,
          type: "alerta_regional",
          title: "📢 NOVO ALERTA NA SUA REGIÃO",
          body: titulo,
          emergency_id: alert.id,
          read: false,
        }))
      );

      // Envia push real (Web Push + nativo) para os destinatários elegíveis
      try {
        await sendPush(app, {
          recipientIds: eligible.map((u) => u.id),
          payload: {
            title: "📢 " + (titulo || "Alerta regional"),
            body: (descricao || titulo || "").slice(0, 200),
            tag: "regional-" + alert.id,
            requireInteraction: false,
            vibrate: [200, 100, 200],
            data: { url: "/alerta/" + alert.id, tipo: "alerta_regional", regional_alert_id: alert.id },
          },
          pushType: "regional",
          regionalAlertId: alert.id,
        });
      } catch (e) {}
    }

    const regiao = area_mode === 'brasil' ? 'Brasil (todos os estados)' : (cidade ? cidade + ' - ' + targetEstado : targetEstado);
    await app.asServiceRole.entities.LeaderAction.create({
      leader_id: user.id,
      leader_name: user.nome_completo || user.full_name,
      estado: targetEstado,
      action: "criou_alerta",
      alert_id: alert.id,
      alert_tipo: tipo,
      regiao,
      raio_km: raio_km || 10,
      destinatarios_estimados: eligible.length,
    });

    return Response.json({ alert_id: alert.id, destinatarios_estimados: eligible.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}