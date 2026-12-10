// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { sendPush } from '../../_shared/pushSend.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const payload = {
      title: "🔔 Teste SOS Entregador",
      body: "Suas notificações estão funcionando.",
      tag: "sos-test",
      requireInteraction: false,
      vibrate: [200, 100, 200],
      data: { url: "/config", tipo: "teste" },
    };
    const results = await sendPush(app, { recipientIds: [user.id], payload, pushType: "test" });
    const anyOk = results.some((r) => r.ok);
    return Response.json({ ok: anyOk, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}