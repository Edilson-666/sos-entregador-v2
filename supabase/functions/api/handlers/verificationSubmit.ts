// @ts-nocheck — código portado do app original (JavaScript sem tipos).
import { createClientFromRequest, SITE_URL } from '../../_shared/client.ts';
import { TERMOS_VERSAO } from '../../_shared/verification.ts';
import { sendAdminEmail } from '../../_shared/adminEmail.ts';

// Envio de nova solicitação de verificação de identidade pelo entregador.
// Valida todos os campos, impede envio duplicado enquanto há solicitação em análise,
// cria um NOVO registro (preservando o histórico) e atualiza o status do usuário.
// O status é definido pelo backend (em_analise) — nunca confiado no valor vindo do cliente.
export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      nome_verificacao, cep, estado, cidade, bairro, rua, numero, complemento, telefone, email,
      documento_type, foto_frente, foto_verso, foto_usuario, termos_aceitos,
    } = body || {};

    // Validações obrigatórias
    if (!nome_verificacao || !String(nome_verificacao).trim()) return Response.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    if (!cep) return Response.json({ error: 'Informe seu CEP.' }, { status: 400 });
    if (!documento_type) return Response.json({ error: 'Selecione o tipo de documento.' }, { status: 400 });
    if (!foto_frente) return Response.json({ error: 'Envie a foto da frente do documento.' }, { status: 400 });
    if (!foto_verso) return Response.json({ error: 'Envie a foto do verso do documento.' }, { status: 400 });
    if (!foto_usuario) return Response.json({ error: 'Envie sua foto de rosto.' }, { status: 400 });
    if (!termos_aceitos) return Response.json({ error: 'É necessário concordar com os termos da plataforma.' }, { status: 400 });
    // Documentos novos ficam na pasta privada, guardados pelo caminho. Cada um
    // só pode usar arquivos da própria pasta ("<id>/...").
    for (const f of [foto_frente, foto_verso, foto_usuario]) {
      const s = String(f);
      if (!/^https?:/i.test(s) && !s.startsWith(user.id + '/')) {
        return Response.json({ error: 'Foto inválida. Envie as fotos de novo.' }, { status: 400 });
      }
    }

    // Impede várias solicitações iguais enquanto uma estiver em análise
    const existing = await app.asServiceRole.entities.IdentityVerification.filter({ user_id: user.id });
    const emAnalise = existing.find((v) => v.status === 'em_analise');
    if (emAnalise) {
      return Response.json({ error: 'Você já possui uma verificação em análise. Aguarde o resultado para enviar uma nova.' }, { status: 400 });
    }

    const nomeDiv = (user.nome_completo || user.full_name || '').trim().toLowerCase() !== String(nome_verificacao).trim().toLowerCase();

    // Cria NOVA solicitação — mantém o histórico das tentativas anteriores
    const record = await app.asServiceRole.entities.IdentityVerification.create({
      user_id: user.id,
      user_name: user.nome_completo || user.full_name,
      nome_verificacao: String(nome_verificacao).trim(),
      nome_completo: String(nome_verificacao).trim(),
      cep,
      cep_verificacao: cep,
      estado: estado || null,
      cidade: cidade || null,
      bairro: bairro || null,
      rua: rua || null,
      numero: numero || null,
      complemento: complemento || null,
      telefone: telefone || null,
      email: email || user.email || null,
      documento_type,
      foto_frente,
      foto_verso,
      foto_usuario,
      // Compatibilidade com o painel existente
      foto_documento: foto_frente,
      selfie_documento: foto_usuario,
      nome_diverge: nomeDiv,
      termos_aceitos: true,
      termos_data: new Date().toISOString(),
      termos_versao: TERMOS_VERSAO,
      status: 'em_analise',
      motivo_reprovacao: '',
    });

    await app.asServiceRole.entities.User.update(user.id, { status_verificacao: 'em_analise', motivo_reprovacao: '' });

    // Notificação in-app: verificação enviada e em análise
    await app.asServiceRole.entities.Notification.create({
      user_id: user.id,
      type: 'verificacao',
      title: 'Verificação enviada',
      body: 'Sua verificação de identidade foi enviada e está em análise. Você receberá uma notificação quando a análise for concluída.',
      read: false,
    });

    // E-mail automático ao Administrador Principal (não bloqueia o envio).
    const d = new Date();
    const nomeVer = String(nome_verificacao).trim();
    const cidadeVer = cidade || '—';
    const estadoVer = estado ? estado : '—';
    const panelLink = SITE_URL + '/admin/usuario/' + user.id;
    const emailBody =
      'Uma nova verificação de identidade foi enviada.\n\n' +
      'Nome: ' + nomeVer + '\n' +
      'Cidade: ' + cidadeVer + '\n' +
      'Estado: ' + estadoVer + '\n' +
      'Data: ' + d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + '\n' +
      'Horário: ' + d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + '\n\n' +
      'Acesse o painel administrativo para analisar a documentação:\n' + panelLink;
    await sendAdminEmail(app, {
      subject: '🪪 Nova verificação recebida — SOS Entregador',
      body: emailBody,
      action: 'Nova verificação recebida — ' + nomeVer,
    });

    return Response.json({ id: record.id, status: 'em_analise' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}