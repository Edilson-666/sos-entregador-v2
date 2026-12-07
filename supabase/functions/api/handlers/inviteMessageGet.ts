// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest, SITE_URL } from '../../_shared/client.ts';

// Retorna a mensagem de convite ativa configurada pelo Administrador Principal.
// A configuração fica em AppSetting (chave "convite_mensagem") como JSON.
// Se não houver configuração, usa um padrão. Respeita ativo + datas de início/término.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const settings = await app.asServiceRole.entities.AppSetting.list("-created_date", 200);
    const raw = settings.find((s) => s.chave === 'convite_mensagem')?.valor;
    let cfg = null;
    if (raw) { try { cfg = JSON.parse(raw); } catch { cfg = null; } }
    if (!cfg) {
      cfg = {
        ativo: true,
        titulo: '🏍️ Ajude o SOS Entregador a crescer!',
        texto: 'Convide seus colegas entregadores para fazer parte da nossa rede de proteção. Quanto mais entregadores participarem, maior será a nossa rede de ajuda.',
        link_template: SITE_URL + '/?convite={user_id}',
        start_date: null,
        end_date: null,
      };
    }

    const now = new Date();
    let withinDate = true;
    // Vigência no horário de Brasília (início/fim do dia brasileiro)
    if (cfg.start_date) { try { if (new Date(cfg.start_date + 'T00:00:00-03:00') > now) withinDate = false; } catch {} }
    if (cfg.end_date) { try { if (new Date(cfg.end_date + 'T23:59:59-03:00') < now) withinDate = false; } catch {} }
    const active = cfg.ativo !== false && withinDate;

    const link = (cfg.link_template || SITE_URL + '/?convite={user_id}')
      .replace('{user_id}', user.id);

    return Response.json({
      active,
      titulo: cfg.titulo || '',
      texto: cfg.texto || '',
      link,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}