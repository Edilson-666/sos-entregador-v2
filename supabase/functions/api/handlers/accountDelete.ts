// @ts-nocheck — mesmo estilo dos outros handlers.
import { createClientFromRequest } from '../../_shared/client.ts';

// "Excluir minha conta" (Configurações). Exigido pela Google Play.
// A própria pessoa apaga a conta dela. O que acontece:
//  - Apaga: documentos e fotos enviados, verificação, notificações,
//    celulares cadastrados para push, cliques/visualizações e o login.
//  - Mantém, SEM nome e SEM foto: o histórico de SOS, mensagens, avaliações e
//    denúncias, porque outras pessoas fazem parte desses registros (segurança).
//  - Registra no log do admin que a conta foi excluída pelo próprio usuário.
export default async function(req) {
  const app = createClientFromRequest(req);
  const user = await app.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  // Proteção: o administrador não pode se apagar por engano e ficar sem admin.
  if (user.role === 'admin') {
    return Response.json({ error: 'A conta do administrador não pode ser excluída por aqui.' }, { status: 400 });
  }

  const uid = user.id;
  const svc = app.asServiceRole.entities;
  const storage = app.asServiceRole.supabase.storage.from('uploads');

  // Log ANTES de apagar (sem CPF/telefone; só o necessário para auditoria).
  const quando = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  await svc.AdminLog.create({
    admin_id: uid,
    admin_name: 'Próprio usuário',
    action: 'Usuário excluiu a própria conta: ' + (user.nome_completo || user.full_name || '—') +
      ' (' + (user.email || 'sem e-mail') + ') — Data/hora: ' + quando,
    target_type: 'User',
    target_id: uid,
  });

  // 1) Arquivos enviados (documentos, selfie, foto de perfil): pasta <uid>/.
  for (let i = 0; i < 20; i++) {
    const { data: files, error } = await storage.list(uid, { limit: 1000 });
    if (error || !files?.length) break;
    const { error: rmErr } = await storage.remove(files.map((f) => `${uid}/${f.name}`));
    if (rmErr) throw rmErr;
    if (files.length < 1000) break;
  }

  // 2) Dados pessoais.
  await svc.IdentityVerification.deleteMany({ user_id: uid });
  await svc.Notification.deleteMany({ user_id: uid });
  await svc.PushDevice.deleteMany({ user_id: uid });
  await svc.PushLog.deleteMany({ user_id: uid });
  await svc.ProximityAlertRecipient.deleteMany({ user_id: uid });
  await svc.ProximityAlertView.deleteMany({ user_id: uid });
  await svc.BenefitClick.deleteMany({ user_id: uid });
  await svc.BenefitView.deleteMany({ user_id: uid });

  // 3) Histórico que fica, mas sem nome e sem foto.
  const anon = 'Usuário excluído';
  await svc.EmergencyAlert.updateMany({ user_id: uid }, { user_name: anon, user_foto: '' });
  await svc.EmergencyResponder.updateMany({ user_id: uid }, { user_name: anon, user_foto: '' });
  await svc.ProximityAlert.updateMany({ user_id: uid }, { user_name: anon, user_foto: '' });
  await svc.Message.updateMany({ sender_id: uid }, { sender_name: anon });
  await svc.Report.updateMany({ reporter_id: uid }, { reporter_name: anon });
  await svc.Report.updateMany({ reported_user_id: uid }, { reported_user_name: anon });
  await svc.Subscription.updateMany({ user_id: uid }, { user_name: anon });

  // 4) Apaga o login. O perfil em "users" é apagado junto (cascade).
  const { error: delErr } = await app.asServiceRole.supabase.auth.admin.deleteUser(uid);
  if (delErr) throw delErr;

  return Response.json({ ok: true });
}
