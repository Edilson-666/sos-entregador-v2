// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { computeAudience, getEligibleUserIds, benefitStatus } from '../../_shared/benefits.ts';
import { sendPush } from '../../_shared/pushSend.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas o Administrador Principal pode publicar anúncios' }, { status: 403 });
    }
    const body = await req.json();
    const {
      id, title, description, company_name, image_url, link_url, whatsapp_link,
      address, city, state, map_link, extra_info, area_mode, target_states, target_cities,
      start_date, end_date,
    } = body;
    if (!title) return Response.json({ error: 'Título é obrigatório' }, { status: 400 });
    if (!start_date || !end_date) return Response.json({ error: 'Data de início e término são obrigatórias' }, { status: 400 });
    if (!area_mode) return Response.json({ error: 'Selecione o público do anúncio' }, { status: 400 });
    if (area_mode === 'estados' && (!target_states || !target_states.length)) return Response.json({ error: 'Selecione ao menos um estado' }, { status: 400 });
    if (area_mode === 'municipios' && (!target_cities || !target_cities.length)) return Response.json({ error: 'Selecione ao menos um município' }, { status: 400 });
    if (new Date(end_date) < new Date(start_date)) return Response.json({ error: 'Data de término anterior à data de início' }, { status: 400 });

    const benefitData = {
      title,
      description: description || null,
      company_name: company_name || null,
      image_url: image_url || null,
      link_url: link_url || null,
      whatsapp_link: whatsapp_link || null,
      address: address || null,
      city: city || null,
      state: state || null,
      map_link: map_link || null,
      extra_info: extra_info || null,
      area_mode,
      target_states: target_states || [],
      target_cities: target_cities || [],
      start_date,
      end_date,
    };
    const audience = await computeAudience(app, { ...benefitData, paused: false });

    let benefit;
    if (id) {
      benefit = await app.asServiceRole.entities.Benefit.update(id, benefitData);
    } else {
      benefit = await app.asServiceRole.entities.Benefit.create({
        ...benefitData,
        audience_estimate: audience,
        notifications_sent: 0,
      });
    }

    // Push + notificação in-app somente para anúncio NOVO e já ativo.
    // Agendados não disparam push automático (sem cron no plano).
    if (!id && benefitStatus(benefit) === 'ativo') {
      const recipientIds = await getEligibleUserIds(app, benefit);
      if (recipientIds.length) {
        await app.asServiceRole.entities.Notification.bulkCreate(
          recipientIds.map((uid) => ({
            user_id: uid,
            type: "beneficio_novo",
            title: "🎁 Novo benefício para entregadores",
            body: (title || "Confira uma nova oferta disponível para você.").slice(0, 200),
            benefit_id: benefit.id,
            read: false,
          }))
        );
        try {
          await sendPush(app, {
            recipientIds,
            payload: {
              title: "🎁 Novo benefício para entregadores",
              body: (description || title || "Confira uma nova oferta disponível para você.").slice(0, 200),
              tag: "benefit-" + benefit.id,
              requireInteraction: false,
              vibrate: [120],
              data: { url: "/beneficio/" + benefit.id, tipo: "beneficio", priority: "normal" },
            },
            pushType: "beneficio",
          });
        } catch (e) {}
        await app.asServiceRole.entities.Benefit.update(benefit.id, { notifications_sent: recipientIds.length });
      }
    }

    return Response.json({ benefit_id: benefit.id, audience_estimate: audience });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}