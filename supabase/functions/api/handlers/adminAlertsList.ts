// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';

// Lista todos os alertas de proximidade para o painel administrativo.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });
    const alerts = await app.asServiceRole.entities.ProximityAlert.list("-created_date", 500);
    return Response.json({ alerts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}