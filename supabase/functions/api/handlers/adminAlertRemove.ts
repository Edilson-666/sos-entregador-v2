// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';

// Moderação: remove um alerta (marca removed_by_admin + encerrado) e registra log.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });
    const body = await req.json();
    const { id } = body || {};
    if (!id) return Response.json({ error: 'id obrigatório' }, { status: 400 });
    await app.asServiceRole.entities.ProximityAlert.update(id, { status: 'encerrado', removed_by_admin: true });
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: user.id,
      admin_name: user.full_name,
      action: 'Removeu alerta de proximidade (moderação)',
      target_type: 'ProximityAlert',
      target_id: id,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}