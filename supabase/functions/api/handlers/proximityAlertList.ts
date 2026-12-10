// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';

// Lista alertas de proximidade relevantes ao usuário (recebidos + criados por ele)
// e a contagem de novos (não lidos). markRead=true marca os destinatários como lidos
// (usado ao abrir a aba Alertas para zerar o badge). Expira alertas vencidos.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const body = await req.json().catch(() => ({}));
    const markRead = !!body?.markRead;

    const nowIso = new Date().toISOString();
    await app.asServiceRole.entities.ProximityAlert.updateMany(
      { status: 'ativo', expires_at: { $lt: nowIso } },
      { $set: { status: 'expirado' } }
    );

    const recipients = await app.asServiceRole.entities.ProximityAlertRecipient.filter({ user_id: user.id }, "-created_date", 200);
    const newCount = recipients.filter((r) => !r.read).length;

    let received = [];
    if (recipients.length) {
      const alertIds = recipients.map((r) => r.alert_id);
      const alerts = await app.asServiceRole.entities.ProximityAlert.filter({ id: { $in: alertIds } }, "-created_date", 200);
      const distMap = {};
      recipients.forEach((r) => { distMap[r.alert_id] = r.distance; });
      received = alerts
        .filter((a) => !a.removed_by_admin)
        .map((a) => ({ ...a, my_distance: distMap[a.id] ?? null }));
    }

    if (markRead && newCount > 0) {
      await app.asServiceRole.entities.ProximityAlertRecipient.updateMany(
        { user_id: user.id, read: false },
        { $set: { read: true } }
      );
    }

    const mine = await app.asServiceRole.entities.ProximityAlert.filter({ user_id: user.id }, "-created_date", 100);

    return Response.json({ received, mine, new_count: newCount });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}