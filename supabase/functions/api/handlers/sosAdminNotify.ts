// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { sendAdminEmail } from '../../_shared/adminEmail.ts';

// Envia e-mail ao Administrador Principal quando um SOS é acionado.
// Nunca bloqueia o SOS: falhas são apenas registradas. Não inclui localização
// completa — apenas tipo/usuário/cidade/estado/data/hora; o detalhe fica no painel.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { emergency_id } = body || {};
    if (!emergency_id) return Response.json({ error: 'emergency_id obrigatório' }, { status: 400 });

    const alert = await app.asServiceRole.entities.EmergencyAlert.get(emergency_id).catch(() => null);
    if (!alert) return Response.json({ error: 'Ocorrência não encontrada' }, { status: 404 });
    // Só quem criou o SOS dispara o e-mail, e só uma vez (evita encher sua caixa).
    if (alert.user_id !== user.id && user.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });
    const ja = await app.asServiceRole.entities.AdminLog.filter({ target_type: 'EmergencyAlertEmail', target_id: emergency_id }, '-created_date', 1);
    if (ja.length) return Response.json({ ok: true, already_sent: true });
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: user.id,
      admin_name: 'Sistema',
      action: 'E-mail de SOS enviado ao administrador',
      target_type: 'EmergencyAlertEmail',
      target_id: emergency_id,
    });
    const owner = await app.asServiceRole.entities.User.get(alert.user_id).catch(() => null);
    const nome = alert.user_name || owner?.nome_completo || owner?.full_name || '—';
    const cidade = owner?.cidade || '—';
    const estado = owner?.estado || '—';
    const d = new Date(alert.created_date || Date.now());

    const body2 =
      'Um entregador acabou de acionar o SOS.\n\n' +
      'Tipo: ' + (alert.tipo || '—') + '\n' +
      'Usuário: ' + nome + '\n' +
      'Cidade: ' + cidade + '\n' +
      'Estado: ' + estado + '\n' +
      'Data: ' + d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + '\n' +
      'Horário: ' + d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + '\n\n' +
      'Localização da ocorrência: disponível no painel administrativo.\n\n' +
      'Acesse o painel para visualizar os detalhes.';

    await sendAdminEmail(app, {
      subject: '🚨 SOS ACIONADO — SOS Entregador',
      body: body2,
      action: 'SOS acionado (' + (alert.tipo || '—') + ') — ' + nome,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}