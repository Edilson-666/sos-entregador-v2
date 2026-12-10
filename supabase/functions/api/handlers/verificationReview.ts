// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { sendPush } from '../../_shared/pushSend.ts';

// Análise da verificação pelo Administrador Principal.
// Ações: aprovar | reprovar | nova (solicitar nova verificação).
// Atualiza status, registra data/admin responsável, envia notificação in-app + push e loga a ação.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const admin = await app.auth.me();
    if (!admin) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (admin.role !== 'admin') return Response.json({ error: 'Apenas o Administrador Principal pode analisar verificações.' }, { status: 403 });

    const body = await req.json();
    const { verification_id, action, motivo } = body || {};
    if (!verification_id) return Response.json({ error: 'ID da verificação é obrigatório.' }, { status: 400 });

    const v = await app.asServiceRole.entities.IdentityVerification.get(verification_id);
    if (!v) return Response.json({ error: 'Verificação não encontrada.' }, { status: 404 });

    const now = new Date().toISOString();
    const adminName = admin.full_name || admin.email || 'Administrador';
    let newStatus = v.status;
    let notifTitle = '';
    let notifBody = '';
    let logAction = '';

    if (action === 'aprovar') {
      newStatus = 'verificado';
      notifTitle = '✅ Verificação aprovada';
      notifBody = 'Sua identidade foi verificada com sucesso. Agora você pode utilizar as funcionalidades liberadas da plataforma.';
      logAction = 'Aprovou verificação';
      await app.asServiceRole.entities.IdentityVerification.update(verification_id, {
        status: 'verificado',
        motivo_reprovacao: '',
        data_analise: now,
        admin_responsavel: adminName,
      });
      // Aprovado já fica "Disponível" para receber SOS (a pessoa pode desligar na tela inicial).
      await app.asServiceRole.entities.User.update(v.user_id, { status_verificacao: 'verificado', motivo_reprovacao: '', disponibilidade: true });
    } else if (action === 'reprovar') {
      newStatus = 'reprovado';
      const motivoText = (motivo || '').trim() || 'Não especificado';
      notifTitle = '❌ Verificação não aprovada';
      notifBody = `Sua verificação não foi aprovada. Motivo: ${motivoText}`;
      logAction = `Reprovou verificação: ${motivoText}`;
      await app.asServiceRole.entities.IdentityVerification.update(verification_id, {
        status: 'reprovado',
        motivo_reprovacao: motivoText,
        data_analise: now,
        admin_responsavel: adminName,
      });
      await app.asServiceRole.entities.User.update(v.user_id, { status_verificacao: 'reprovado', motivo_reprovacao: motivoText });
    } else if (action === 'nova') {
      newStatus = 'pendente';
      const motivoText = (motivo || '').trim() || 'Solicitar nova verificação';
      notifTitle = '🔄 Nova verificação solicitada';
      notifBody = 'O administrador solicitou que você refaça sua verificação de identidade. Acesse o app para enviar novamente.';
      logAction = 'Solicitou nova verificação';
      await app.asServiceRole.entities.IdentityVerification.update(verification_id, {
        status: 'pendente',
        motivo_reprovacao: motivoText,
        data_analise: now,
        admin_responsavel: adminName,
      });
      await app.asServiceRole.entities.User.update(v.user_id, { status_verificacao: 'pendente', motivo_reprovacao: '' });
    } else {
      return Response.json({ error: 'Ação inválida. Use aprovar, reprovar ou nova.' }, { status: 400 });
    }

    // Log administrativo (auditoria)
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: admin.id,
      admin_name: admin.full_name,
      action: logAction,
      target_type: 'IdentityVerification',
      target_id: verification_id,
    });

    // Notificação in-app
    await app.asServiceRole.entities.Notification.create({
      user_id: v.user_id,
      type: 'verificacao',
      title: notifTitle,
      body: notifBody,
      read: false,
    });

    // Push (best-effort)
    try {
      await sendPush(app, {
        recipientIds: [v.user_id],
        payload: {
          title: notifTitle,
          body: notifBody,
          tag: 'verificacao-' + verification_id,
          requireInteraction: false,
          vibrate: [120],
          data: { url: '/verificacao', tipo: 'verificacao', priority: action === 'aprovar' ? 'normal' : 'high' },
        },
        pushType: 'regional',
      });
    } catch (e) {}

    return Response.json({ ok: true, status: newStatus });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}