// @ts-nocheck — mesmo estilo dos outros handlers.
import { createClientFromRequest } from '../../_shared/client.ts';
import { sha256Hex } from '../../_shared/locationToken.ts';

// Recebe a localização do serviço "modo Disponível" do Android (sem login:
// usa o código do celular). Responde { stop: true } quando o serviço deve
// parar: código inválido, conta não aprovada/bloqueada ou "Disponível" desligado.
const MIN_INTERVAL_MS = 60 * 1000;

export default async function(req) {
  const app = createClientFromRequest(req);
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === 'string' ? body.token : '';
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!/^[0-9a-f]{64}$/.test(token)) return Response.json({ stop: true }, { status: 401 });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return Response.json({ error: 'Coordenadas inválidas' }, { status: 400 });
  }

  const db = app.asServiceRole.supabase;
  const { data: row } = await db.from('location_token')
    .select('id, user_id, last_used').eq('token_hash', await sha256Hex(token)).maybeSingle();
  if (!row) return Response.json({ stop: true }, { status: 401 });

  const { data: user } = await db.from('users')
    .select('id, role, status_verificacao, bloqueado, suspenso, disponibilidade').eq('id', row.user_id).maybeSingle();
  const approved = user && (user.role === 'admin' || user.role === 'lider_estadual' || user.status_verificacao === 'verificado');
  if (!approved || user.bloqueado || user.suspenso || !user.disponibilidade) {
    await db.from('location_token').delete().eq('id', row.id);
    return Response.json({ stop: true });
  }

  // Evita gravar mais de uma vez por minuto.
  if (row.last_used && Date.now() - new Date(row.last_used).getTime() < MIN_INTERVAL_MS) {
    return Response.json({ ok: true, skipped: true });
  }
  const now = new Date().toISOString();
  const { error } = await db.from('users')
    .update({ latitude: lat, longitude: lng, localizacao_atualizada: now }).eq('id', user.id);
  if (error) throw error;
  await db.from('location_token').update({ last_used: now }).eq('id', row.id);
  return Response.json({ ok: true });
}
