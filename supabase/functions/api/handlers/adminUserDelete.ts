// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { removeUserFolder } from '../../_shared/storageCleanup.ts';

// Exclusão de conta de usuário — restrita ao ADMINISTRADOR PRINCIPAL.
// A permissão é validada no BACKEND: papel "admin" + e-mail configurado em
// AppSetting ("admin_email"). Usuários comuns, líderes e outros administradores
// sem essa permissão recebem 403 (Acesso negado), mesmo que o botão esteja oculto.
// O log administrativo é registrado ANTES da exclusão. Política de retenção:
// dados pessoais elimináveis são removidos; registros de auditoria/segurança
// (SOS, denúncias, avaliações, mensagens, assinaturas, logs) são mantidos.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const admin = await app.auth.me();
    if (!admin) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (admin.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });
    // Se o e-mail do Administrador Principal estiver configurado (AppSetting
    // "admin_email"), apenas ele pode excluir contas; outros administradores,
    // líderes e usuários comuns recebem Acesso negado.
    const settings = await app.asServiceRole.entities.AppSetting.list("-created_date", 200);
    const mainAdminEmail = (settings.find((s) => s.chave === 'admin_email')?.valor || '').trim().toLowerCase();
    if (mainAdminEmail && (admin.email || '').trim().toLowerCase() !== mainAdminEmail) {
      return Response.json({ error: 'Acesso negado' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { user_id, motivo } = body || {};
    if (!user_id) return Response.json({ error: 'user_id obrigatório' }, { status: 400 });
    if (user_id === admin.id) {
      return Response.json({ error: 'Você não pode excluir a própria conta por aqui. Use Configurações → Excluir conta.' }, { status: 400 });
    }

    const target = await app.asServiceRole.entities.User.get(user_id).catch(() => null);
    if (!target) return Response.json({ error: 'Usuário não encontrado.' }, { status: 404 });

    // Log administrativo ANTES da exclusão (data/hora ficam no created_date do log, horário de Brasília)
    const quando = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const nome = target.nome_completo || target.full_name || '—';
    const motivoText = (motivo || '').trim();
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: admin.id,
      admin_name: admin.full_name || admin.email,
      action: 'Excluiu conta de usuário: ' + nome + ' (' + (target.email || 'sem e-mail') + ') — Data/hora: ' + quando +
        (motivoText ? ' — Motivo: ' + motivoText : ''),
      target_type: 'User',
      target_id: user_id,
    });

    // Dados pessoais elimináveis (documentos, fotos de verificação, notificações, dispositivos push)
    // Arquivos dos documentos (pasta privada).
    await removeUserFolder(app.asServiceRole.supabase, 'documentos', user_id);
    await app.asServiceRole.entities.IdentityVerification.deleteMany({ user_id });
    await app.asServiceRole.entities.Notification.deleteMany({ user_id });
    await app.asServiceRole.entities.PushDevice.deleteMany({ user_id });
    await app.asServiceRole.entities.PushLog.deleteMany({ user_id });
    await app.asServiceRole.entities.ProximityAlertRecipient.deleteMany({ user_id });
    await app.asServiceRole.entities.ProximityAlertView.deleteMany({ user_id });

    // Mantidos por obrigação legal/auditoria/histórico: EmergencyAlert,
    // EmergencyResponder, Message, Rating, Report, Subscription, ProximityAlert, AdminLog.

    // Excluir a conta; se a plataforma não permitir excluir o registro,
    // desativar e anonimizar os dados pessoais do usuário.
    let mode = 'excluida';
    try {
      // Remove o login (auth) — o perfil em "users" é apagado junto (cascade).
      const { error: delErr } = await app.asServiceRole.supabase.auth.admin.deleteUser(user_id);
      if (delErr) throw delErr;
    } catch (e) {
      mode = 'desativada';
      await app.asServiceRole.entities.User.update(user_id, {
        bloqueado: true,
        suspenso: true,
        nome_completo: 'Usuário excluído',
        nome_preferido: '',
        telefone: '',
        cpf: '',
        cep: '',
        rua: '',
        numero: '',
        complemento: '',
        bairro: '',
        foto: '',
        latitude: 0,
        longitude: 0,
        status_verificacao: 'reprovado',
        motivo_reprovacao: 'Conta excluída pelo Administrador Principal',
      });
    }

    return Response.json({ ok: true, mode });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}