// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const admin = await app.auth.me();
    if (!admin) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (admin.role !== 'admin') {
      return Response.json({ error: 'Acesso restrito ao Administrador Principal' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const targetId = body.user_id;
    if (!targetId) return Response.json({ error: 'user_id obrigatório' }, { status: 400 });

    const target = await app.asServiceRole.entities.User.get(targetId);
    const verifications = await app.asServiceRole.entities.IdentityVerification.filter({ user_id: targetId }, "-created_date", 50);
    const sosAlerts = await app.asServiceRole.entities.EmergencyAlert.filter({ user_id: targetId }, "-created_date", 100);
    const sosIds = new Set(sosAlerts.map((a) => a.id));
    const allResponders = await app.asServiceRole.entities.EmergencyResponder.list("-created_date", 500);
    const sosResponders = allResponders.filter((r) => sosIds.has(r.emergency_id));
    const ratingsReceived = await app.asServiceRole.entities.Rating.filter({ evaluated_user_id: targetId }, "-created_date", 100);
    const ratingsGiven = await app.asServiceRole.entities.Rating.filter({ evaluator_id: targetId }, "-created_date", 100);
    const reportsRelated = await app.asServiceRole.entities.Report.filter({ reported_user_id: targetId }, "-created_date", 100);
    const reportsMade = await app.asServiceRole.entities.Report.filter({ reporter_id: targetId }, "-created_date", 100);
    const notifications = await app.asServiceRole.entities.Notification.filter({ user_id: targetId }, "-created_date", 50);

    // Audit log: admin accessed sensitive data (documento, selfie, vídeo, endereço, telefone, verificação)
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: admin.id,
      admin_name: admin.full_name,
      action: "Acesso a dados sensíveis (documento, selfie, vídeo, endereço, telefone, verificação)",
      target_type: "User",
      target_id: targetId,
    });

    return Response.json({
      user: target,
      verifications,
      sosAlerts,
      sosResponders,
      ratingsReceived,
      ratingsGiven,
      reportsRelated,
      reportsMade,
      notifications,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}