// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Acesso restrito ao administrador' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    let benefit_id = body.benefit_id;
    if (!benefit_id) {
      const url = new URL(req.url);
      benefit_id = url.searchParams.get('benefit_id');
    }
    if (!benefit_id) return Response.json({ error: 'benefit_id obrigatório' }, { status: 400 });

    const benefit = await app.asServiceRole.entities.Benefit.get(benefit_id);
    const views = await app.asServiceRole.entities.BenefitView.filter({ benefit_id }, "-created_date", 1000);
    const clicks = await app.asServiceRole.entities.BenefitClick.filter({ benefit_id }, "-created_date", 1000);
    const users = await app.asServiceRole.entities.User.list("-created_date", 1000);
    const userState = {};
    users.forEach((u) => { userState[u.id] = u.estado; });

    const regions = {};
    const regionClicks = {};
    views.forEach((v) => {
      const uf = userState[v.user_id] || "OUTROS";
      regions[uf] = (regions[uf] || 0) + 1;
    });
    clicks.forEach((c) => {
      const uf = userState[c.user_id] || "OUTROS";
      regionClicks[uf] = (regionClicks[uf] || 0) + 1;
    });

    const audiencePerRegion = {};
    if (benefit.area_mode === 'estados') {
      (benefit.target_states || []).forEach((uf) => {
        audiencePerRegion[uf] = users.filter((u) => !u.bloqueado && u.estado === uf).length;
      });
    } else if (benefit.area_mode === 'municipios') {
      (benefit.target_cities || []).forEach((key) => {
        const uf = key.split("|")[0];
        const cityName = key.split("|")[1];
        audiencePerRegion[key] = users.filter((u) => !u.bloqueado && u.estado === uf && u.cidade === cityName).length;
      });
    }

    const totalViews = views.length;
    const totalClicks = clicks.length;
    const clickUsers = new Set(clicks.map((c) => c.user_id));
    const ctr = totalViews > 0 ? Math.round((totalClicks / totalViews) * 10000) / 100 : null;

    const regionKeys = new Set([...Object.keys(regions), ...Object.keys(audiencePerRegion)]);
    const regionList = [...regionKeys].map((k) => ({
      uf: k,
      views: regions[k] || 0,
      clicks: regionClicks[k] || 0,
      audience: audiencePerRegion[k] != null ? audiencePerRegion[k] : null,
    }));

    return Response.json({
      audience_estimate: benefit.audience_estimate || 0,
      notifications_sent: benefit.notifications_sent || 0,
      views_total: totalViews,
      views_unique: totalViews,
      clicks_total: totalClicks,
      clicks_unique: clickUsers.size,
      first_view: views.length ? views[views.length - 1].created_date : null,
      last_view: views.length ? views[0].created_date : null,
      ctr,
      regions: regionList,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}