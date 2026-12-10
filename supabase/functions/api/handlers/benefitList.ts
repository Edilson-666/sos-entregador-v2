// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { isLive, matchesUser } from '../../_shared/benefits.ts';

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isApproved(user)) return notApprovedResponse();
    const benefits = await app.entities.Benefit.list("-created_date", 200);
    const live = benefits.filter((b) => matchesUser(b, user) && isLive(b));
    const views = await app.asServiceRole.entities.BenefitView.filter({ user_id: user.id });
    const seenIds = new Set(views.map((v) => v.benefit_id));
    const list = live.map((b) => ({ id: b.id, title: b.title, description: b.description, company_name: b.company_name, image_url: b.image_url, city: b.city, state: b.state, end_date: b.end_date, area_mode: b.area_mode, target_states: b.target_states, target_cities: b.target_cities, viewed: seenIds.has(b.id) }));
    const new_count = list.filter((b) => !b.viewed).length;
    return Response.json({ benefits: list, new_count });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}