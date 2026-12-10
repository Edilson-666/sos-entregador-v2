// @ts-nocheck — mesmo estilo dos outros handlers.
import { createClientFromRequest } from '../../_shared/client.ts';

// Desliga o "modo Disponível": o código do celular deixa de valer.
export default async function(req) {
  const app = createClientFromRequest(req);
  const user = await app.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { error } = await app.asServiceRole.supabase.from('location_token').delete().eq('user_id', user.id);
  if (error) throw error;
  return Response.json({ ok: true });
}
