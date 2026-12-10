// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

// Encerra um alerta ativo. Apenas o dono (ou admin).
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json();
    const { id } = body || {};
    if (!id) return Response.json({ error: 'id obrigatório' }, { status: 400 });
    const alert = await app.asServiceRole.entities.ProximityAlert.get(id);
    if (!alert) return Response.json({ error: 'Alerta não encontrado' }, { status: 404 });
    if (alert.user_id !== user.id && user.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });
    await app.asServiceRole.entities.ProximityAlert.update(id, { status: 'encerrado' });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}