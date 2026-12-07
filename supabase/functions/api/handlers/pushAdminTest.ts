// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { sendPush } from '../../_shared/pushSend.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores' }, { status: 403 });
    }
    const body = await req.json();
    const { user_id } = body || {};
    if (!user_id) return Response.json({ error: 'user_id obrigatorio' }, { status: 400 });
    const payload = {
      title: "🔔 Teste de Push (Admin)",
      body: "Teste de notificação enviado pelo administrador.",
      tag: "sos-admin-test",
      requireInteraction: false,
      vibrate: [200, 100, 200],
      data: { url: "/config", tipo: "teste" },
    };
    const results = await sendPush(app, { recipientIds: [user_id], payload, pushType: "admin_test" });
    const anyOk = results.some((r) => r.ok);
    return Response.json({ ok: anyOk, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}