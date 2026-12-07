// @ts-nocheck — código portado do app original (JavaScript sem tipos).
// Envio de e-mail automático ao Administrador Principal + registro no log.
// O endereço de e-mail administrativo fica em AppSetting (chave "admin_email").
// Usa SendEmail no service role. Falhas são registradas no AdminLog, mas nunca
// propagadas — o fluxo do usuário (verificação / SOS) não pode ser bloqueado
// por uma falha de e-mail.
export async function sendAdminEmail(app, { subject, body, action }) {
  try {
    const settings = await app.asServiceRole.entities.AppSetting.list("-created_date", 200);
    const adminEmail = settings.find((s) => s.chave === "admin_email")?.valor;
    if (!adminEmail) {
      await app.asServiceRole.entities.AdminLog.create({
        admin_id: "sistema",
        admin_name: "Sistema",
        action: `E-mail ao administrador NÃO enviado (admin_email não configurado): ${action || subject}`,
      });
      return { ok: false, reason: "admin_email não configurado" };
    }
    await app.asServiceRole.integrations.Core.SendEmail({ to: adminEmail, subject, body });
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: "sistema",
      admin_name: "Sistema",
      action: `E-mail enviado ao administrador: ${action || subject}`,
    });
    return { ok: true };
  } catch (e) {
    await app.asServiceRole.entities.AdminLog.create({
      admin_id: "sistema",
      admin_name: "Sistema",
      action: `Falha ao enviar e-mail ao administrador (${action || subject}): ${e.message || String(e)}`,
    });
    return { ok: false, error: e.message || String(e) };
  }
}