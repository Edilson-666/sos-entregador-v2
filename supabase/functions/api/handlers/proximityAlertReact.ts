// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

// Reage a um alerta (like/thanks). Apenas destinatários. Uma reação por usuário
// por alerta: reagir igual remove; reagir diferente troca. Recalcula contadores
// a partir das reações reais (não confia no cliente).
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { id, type } = body || {};
    if (!id) return Response.json({ error: 'id obrigatório' }, { status: 400 });
    if (!['like', 'thanks'].includes(type)) return Response.json({ error: 'type inválido' }, { status: 400 });

    const alert = await app.asServiceRole.entities.ProximityAlert.get(id);
    if (!alert) return Response.json({ error: 'Alerta não encontrado' }, { status: 404 });
    if (alert.status !== 'ativo') return Response.json({ error: 'Alerta não está ativo' }, { status: 400 });

    const recipient = (await app.asServiceRole.entities.ProximityAlertRecipient.filter({ alert_id: id, user_id: user.id }))[0];
    if (!recipient) return Response.json({ error: 'Acesso negado' }, { status: 403 });

    const existing = (await app.asServiceRole.entities.ProximityAlertReaction.filter({ alert_id: id, user_id: user.id }))[0];
    let newType = type;
    if (existing) {
      if (existing.type === type) {
        await app.asServiceRole.entities.ProximityAlertReaction.delete(existing.id);
        newType = null;
      } else {
        await app.asServiceRole.entities.ProximityAlertReaction.update(existing.id, { type });
      }
    } else {
      await app.asServiceRole.entities.ProximityAlertReaction.create({ alert_id: id, user_id: user.id, type });
    }

    const reactions = await app.asServiceRole.entities.ProximityAlertReaction.filter({ alert_id: id });
    const likes = reactions.filter((r) => r.type === 'like').length;
    const thanks = reactions.filter((r) => r.type === 'thanks').length;
    await app.asServiceRole.entities.ProximityAlert.update(id, { likes_count: likes, thanks_count: thanks });

    return Response.json({ my_reaction: newType, likes_count: likes, thanks_count: thanks });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}