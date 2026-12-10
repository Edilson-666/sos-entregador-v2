// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

// Detalhe de um alerta. Acesso liberado ao dono, admin ou destinatário.
// Registra UMA visualização por destinatário (idempotente) e devolve reações.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { id } = body || {};
    if (!id) return Response.json({ error: 'id obrigatório' }, { status: 400 });

    let alert = await app.asServiceRole.entities.ProximityAlert.get(id);
    if (!alert) return Response.json({ error: 'Alerta não encontrado' }, { status: 404 });
    if (alert.removed_by_admin && user.role !== 'admin') return Response.json({ error: 'Alerta removido' }, { status: 404 });

    // Expiração sob demanda
    if (alert.status === 'ativo' && alert.expires_at && new Date(alert.expires_at) < new Date()) {
      await app.asServiceRole.entities.ProximityAlert.update(id, { status: 'expirado' });
      alert = { ...alert, status: 'expirado' };
    }

    const isOwner = alert.user_id === user.id;
    const isAdmin = user.role === 'admin';
    const recipient = (await app.asServiceRole.entities.ProximityAlertRecipient.filter({ alert_id: id, user_id: user.id }))[0];
    const isRecipient = !!recipient;
    if (!isOwner && !isAdmin && !isRecipient) return Response.json({ error: 'Acesso negado' }, { status: 403 });

    let viewsCount = alert.views_count || 0;
    if (isRecipient && !isOwner) {
      const existing = await app.asServiceRole.entities.ProximityAlertView.filter({ alert_id: id, user_id: user.id });
      if (existing.length === 0) {
        await app.asServiceRole.entities.ProximityAlertView.create({ alert_id: id, user_id: user.id });
        viewsCount = (alert.views_count || 0) + 1;
        await app.asServiceRole.entities.ProximityAlert.update(id, { views_count: viewsCount });
      }
    }

    const reactions = await app.asServiceRole.entities.ProximityAlertReaction.filter({ alert_id: id });
    const likes = reactions.filter((r) => r.type === 'like').length;
    const thanks = reactions.filter((r) => r.type === 'thanks').length;
    const myReaction = reactions.find((r) => r.user_id === user.id);

    return Response.json({
      alert: { ...alert, views_count: viewsCount },
      my_distance: recipient?.distance ?? null,
      my_reaction: myReaction?.type || null,
      likes_count: likes,
      thanks_count: thanks,
      is_owner: isOwner,
      is_admin: isAdmin,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}