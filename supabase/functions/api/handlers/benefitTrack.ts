// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { benefit_id, action, link_url } = body;
    if (!benefit_id) return Response.json({ error: 'benefit_id obrigatório' }, { status: 400 });

    if (action === 'view') {
      // Deduplica: 1 visualização por usuário por anúncio.
      const existing = await app.asServiceRole.entities.BenefitView.filter({ benefit_id, user_id: user.id });
      if (!existing.length) {
        await app.asServiceRole.entities.BenefitView.create({ benefit_id, user_id: user.id });
        return Response.json({ ok: true, already_viewed: false });
      }
      return Response.json({ ok: true, already_viewed: true });
    }
    if (action === 'click') {
      await app.asServiceRole.entities.BenefitClick.create({
        benefit_id,
        user_id: user.id,
        link_url: link_url || null,
      });
      return Response.json({ ok: true });
    }
    return Response.json({ error: 'action inválido' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}