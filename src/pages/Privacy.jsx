import React from "react";

// Contato do responsável pelos dados (aparece publicamente nesta página).
export const PRIVACY_CONTACT_EMAIL = "sos.entregador.brasil@gmail.com";
// Atualize esta data sempre que mudar o texto da política.
const LAST_UPDATED = "10/12/2026";

export default function Privacy() {
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <h1 className="text-xl font-bold">Política de Privacidade</h1>
      <p className="text-muted-foreground">Última atualização: {LAST_UPDATED}</p>

      <Section title="1. Quem somos">
        O SOS Entregador é uma plataforma gratuita de segurança, ajuda e comunicação entre entregadores, disponível como aplicativo Android e site. Ele não substitui os serviços oficiais de emergência (Polícia 190, SAMU 192, Bombeiros 193). Esta política explica quais dados tratamos e por quê, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). Contato do responsável pelos dados: <Email />.
      </Section>

      <Section title="2. Dados que coletamos">
        <List items={[
          "Cadastro: nome completo, apelido, CPF, data de nascimento, telefone, e-mail, endereço (CEP, rua, número, bairro, cidade e estado) e plataforma de entregas em que trabalha.",
          "Verificação de identidade: fotos de documentos e selfie enviadas por você para o administrador confirmar sua identidade.",
          "Localização: posição GPS do celular, para que o SOS chegue a quem está perto de verdade. Com o aplicativo aberto, ao abrir o app e a cada poucos minutos. No aplicativo Android, enquanto você estiver \"Disponível\", a cada 3 minutos também com a tela apagada ou usando outro app, sempre com uma notificação fixa visível. Também quando você envia um SOS ou cria um alerta. Com \"Disponível\" desligado, não coletamos localização com o aplicativo fechado. Outros entregadores nunca recebem sua posição exata fora de um SOS.",
          "Áudio: gravação de voz, só quando você toca em gravar um alerta de proximidade. O áudio fica no alerta para os entregadores avisados ouvirem.",
          "Uso do aplicativo: ocorrências e alertas que você cria ou responde, avaliações, denúncias e notificações recebidas.",
          "Dispositivo: identificador do celular para notificações (token do Firebase Cloud Messaging).",
        ]} />
      </Section>

      <Section title="3. Para que usamos os dados">
        <List items={[
          "Criar e manter sua conta e permitir o login.",
          "Verificar sua identidade: o administrador aprova ou reprova cada cadastro antes de liberar o uso do aplicativo.",
          "Encontrar entregadores próximos quando alguém pede ajuda e avisar essas pessoas.",
          "Enviar notificações de SOS, alertas da sua região e avisos sobre o seu cadastro.",
          "Prevenir abusos, como SOS falsos e perfis falsos, e atender denúncias.",
        ]} />
        Não vendemos seus dados e não usamos seus dados para publicidade.
      </Section>

      <Section title="4. Com quem compartilhamos">
        <List items={[
          "Outros entregadores: durante um SOS ou alerta ativo, entregadores próximos veem seu nome ou apelido, o tipo de ocorrência e sua localização aproximada. Seu CPF, documentos e endereço residencial nunca são mostrados a outros usuários.",
          "Administradores da plataforma: veem os dados de cadastro e os documentos para aprovar contas e atender denúncias.",
          "Prestadores de serviço que fazem o aplicativo funcionar: Supabase (banco de dados, login e armazenamento de arquivos), Google Firebase (notificações no celular), OpenStreetMap/Nominatim e OSRM (converter coordenadas em endereço e calcular rotas), ViaCEP e IBGE (preencher endereço a partir do CEP).",
          "Autoridades, quando houver obrigação legal ou ordem judicial.",
        ]} />
      </Section>

      <Section title="5. Seus direitos">
        Você pode pedir a qualquer momento: confirmação de que tratamos seus dados, acesso, correção, portabilidade, informação sobre com quem compartilhamos e exclusão dos seus dados. Para isso, escreva para <Email />.
      </Section>

      <Section title="6. Como excluir sua conta e seus dados">
        <List items={[
          "Pelo aplicativo: Configurações → Excluir minha conta. A exclusão é imediata e não pode ser desfeita.",
          <>Por e-mail: envie um pedido para <Email /> a partir do e-mail cadastrado, com o assunto "Excluir minha conta". Respondemos em até 15 dias.</>,
        ]} />
        <p className="font-medium mt-2">O que apagamos:</p>
        <List items={[
          "Seu perfil e seus dados de cadastro (nome, CPF, telefone, endereço, localização e foto).",
          "Os documentos, a selfie e os demais arquivos que você enviou.",
          "Suas notificações, os celulares cadastrados para notificações e seu login.",
        ]} />
        <p className="font-medium mt-2">O que guardamos, e por quê:</p>
        <List items={[
          "O histórico de SOS, alertas, mensagens, avaliações e denúncias de que você participou, sem o seu nome e sem a sua foto. Outros entregadores também fazem parte desses registros, e eles servem para segurança e para investigar abusos.",
          "Um registro de que a conta foi excluída (nome, e-mail, data e hora), visível só para o administrador, para auditoria e cumprimento da lei.",
        ]} />
      </Section>

      <Section title="7. Por quanto tempo guardamos">
        Mantemos os dados enquanto sua conta estiver ativa. A localização em tempo real é usada somente durante ocorrências ativas. Depois da exclusão da conta, os dados pessoais são apagados na hora. Fica guardado apenas o que está descrito no item 6.
      </Section>

      <Section title="8. Segurança">
        Os dados trafegam criptografados (HTTPS). O acesso ao banco de dados é controlado por regras que permitem a cada pessoa ver apenas os próprios dados, e somente administradores veem dados de cadastro e documentos. Ações administrativas ficam registradas.
      </Section>

      <Section title="9. Idade mínima">
        O SOS Entregador é destinado a maiores de 18 anos. Não aprovamos cadastros de menores de idade.
      </Section>

      <Section title="10. Mudanças nesta política">
        Podemos atualizar esta política. A data da última atualização fica no topo da página, e mudanças importantes serão avisadas no aplicativo.
      </Section>

      <Section title="11. Contato">
        Dúvidas ou pedidos sobre seus dados: <Email />.
      </Section>
    </div>
  );
}

function Email() {
  return (
    <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`} className="text-red-500 underline whitespace-nowrap">
      {PRIVACY_CONTACT_EMAIL}
    </a>
  );
}

function List({ items }) {
  return (
    <ul className="list-disc pl-5 space-y-1 my-1">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-1">
      <h2 className="font-semibold text-foreground">{title}</h2>
      <div className="text-muted-foreground">{children}</div>
    </div>
  );
}
