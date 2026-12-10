// @ts-nocheck — mesmo estilo dos outros handlers.
import { createClientFromRequest } from '../../_shared/client.ts';

// Move os documentos de verificação ANTIGOS da pasta pública ("uploads") para
// a pasta privada ("documentos"). Só o admin. Pode ser chamado mais de uma vez:
// o que já foi movido é ignorado. Cada chamada processa um lote.
const FIELDS = ['foto_frente', 'foto_verso', 'foto_usuario', 'foto_documento', 'selfie_documento', 'video_verificacao'];
const MARK = '/storage/v1/object/public/uploads/';
const BATCH = 25;

function oldPath(value) {
  if (typeof value !== 'string') return null;
  const i = value.indexOf(MARK);
  if (i < 0) return null;
  return decodeURIComponent(value.slice(i + MARK.length).split('?')[0]);
}

export default async function(req) {
  const app = createClientFromRequest(req);
  const user = await app.auth.me();
  if (!user || user.role !== 'admin') return Response.json({ error: 'Acesso negado' }, { status: 403 });

  const svc = app.asServiceRole;
  const storage = svc.supabase.storage;
  const all = await svc.entities.IdentityVerification.list('-created_date', 5000);
  const pending = all.filter((v) => FIELDS.some((f) => oldPath(v[f])));

  let moved = 0;
  const errors = [];
  for (const v of pending.slice(0, BATCH)) {
    const changes = {};
    const toRemove = [];
    for (const f of FIELDS) {
      const path = oldPath(v[f]);
      if (!path) continue;
      // O mesmo arquivo pode estar em dois campos (ex.: foto_frente e foto_documento).
      if (!toRemove.includes(path)) {
        const { data: blob, error: dlErr } = await storage.from('uploads').download(path);
        if (dlErr || !blob) { errors.push(`${v.id}/${f}: ${dlErr?.message || 'arquivo não encontrado'}`); continue; }
        const { error: upErr } = await storage.from('documentos').upload(path, blob, {
          contentType: blob.type || undefined, upsert: true,
        });
        if (upErr) { errors.push(`${v.id}/${f}: ${upErr.message}`); continue; }
        toRemove.push(path);
      }
      changes[f] = path;
    }
    if (Object.keys(changes).length) {
      await svc.entities.IdentityVerification.update(v.id, changes);
      // Só apaga da pasta pública depois que o registro aponta para a privada.
      if (toRemove.length) await storage.from('uploads').remove(toRemove);
      moved++;
    }
  }

  return Response.json({
    ok: true,
    moved,
    remaining: Math.max(0, pending.length - moved),
    errors: errors.slice(0, 10),
  });
}
