// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { endpoint, platform, userAgent, permission } = body || {};
    if (!endpoint) return Response.json({ error: 'endpoint obrigatório' }, { status: 400 });
    if (platform !== 'native') {
      return Response.json({ error: 'Somente notificações nativas do aplicativo são aceitas.' }, { status: 400 });
    }

    const existing = await app.asServiceRole.entities.PushDevice.filter({ endpoint });
    if (existing.length) {
      const d = existing[0];
      await app.asServiceRole.entities.PushDevice.update(d.id, {
        user_id: user.id,
        active: true,
        permission: permission || d.permission || 'granted',
        platform: 'native',
        user_agent: userAgent || d.user_agent,
        last_used: new Date().toISOString(),
      });
      return Response.json({ ok: true, updated: d.id });
    }

    const dev = await app.asServiceRole.entities.PushDevice.create({
      user_id: user.id,
      endpoint,
      platform: 'native',
      user_agent: userAgent,
      active: true,
      permission: permission || 'granted',
      last_used: new Date().toISOString(),
    });
    return Response.json({ ok: true, created: dev.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}