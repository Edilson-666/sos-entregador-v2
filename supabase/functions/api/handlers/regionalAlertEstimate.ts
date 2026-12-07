// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { getEligibleUsers, canLeaderSendTo } from '../../_shared/regionalAlerts.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'lider_estadual' || !user.lider_ativo) {
      return Response.json({ error: 'Apenas líderes estaduais ativos podem estimar alertas' }, { status: 403 });
    }
    const body = await req.json();
    const { area_mode, estado, cidade, raio_km, center_lat, center_lng } = body;
    const targetEstado = area_mode === 'brasil' ? 'TODOS' : estado;
    if (!targetEstado) return Response.json({ error: 'Selecione a área do alerta' }, { status: 400 });
    if (!canLeaderSendTo(user, targetEstado)) {
      return Response.json({ error: 'Você não está autorizado a enviar alertas para esta área' }, { status: 403 });
    }
    const eligible = await getEligibleUsers(app, { estado: targetEstado, cidade: cidade || null, area_mode, raio_km, center_lat, center_lng });
    return Response.json({ estimativa: eligible.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}