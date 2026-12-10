// @ts-nocheck — mesmo estilo dos outros handlers.
import { createClientFromRequest } from '../../_shared/client.ts';
import { isApproved, notApprovedResponse } from '../../_shared/approval.ts';
import { newToken, sha256Hex } from '../../_shared/locationToken.ts';

// Liga o "modo Disponível" neste celular: gera um código novo para o serviço
// de localização do Android. Apaga os códigos antigos da pessoa (um celular por vez).
export default async function(req) {
  const app = createClientFromRequest(req);
  const user = await app.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isApproved(user)) return notApprovedResponse();
  if (user.bloqueado || user.suspenso) return Response.json({ error: 'Conta bloqueada.' }, { status: 403 });

  const db = app.asServiceRole.supabase;
  const token = newToken();
  const { error: delErr } = await db.from('location_token').delete().eq('user_id', user.id);
  if (delErr) throw delErr;
  const { error } = await db.from('location_token').insert({ user_id: user.id, token_hash: await sha256Hex(token) });
  if (error) throw error;
  return Response.json({ token });
}
