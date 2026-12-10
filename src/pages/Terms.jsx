import React from "react";
// Atualize esta data sempre que mudar o texto dos termos.
const LAST_UPDATED = "10/12/2026";

export default function Terms() {
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <h1 className="text-xl font-bold">Termos de Uso</h1>
      <p className="text-muted-foreground">Última atualização: {LAST_UPDATED}</p>

      <Section title="1. Natureza do serviço">
        O SOS Entregador é uma ferramenta de apoio entre entregadores. NÃO substitui a Polícia (190), SAMU (192) ou Bombeiros (193). Em situações de risco de vida, contate imediatamente os serviços oficiais.
      </Section>

      <Section title="2. Cadastro e verificação">
        Para utilizar os recursos de emergência, você deve concluir o cadastro e passar pela verificação de identidade. O administrador pode aprovar, reprovar ou bloquear contas.
      </Section>

      <Section title="3. Uso adequado do SOS">
        O botão SOS deve ser acionado somente em situações reais de emergência. O acionamento falso ou abusivo pode resultar em suspensão ou bloqueio da conta. Acionamentos legítimos repetidos não são punidos.
      </Section>

      <Section title="4. Assinatura">
        O uso pleno dos recursos requer assinatura anual de R$ 50,00. O período de teste pode ser configurado pelo administrador. Assinaturas vencidas limitam o acesso aos recursos.
      </Section>

      <Section title="5. Conduta">
        Você concorda em: não criar perfis falsos, não ameaçar ou abusar de outros usuários, não divulgar informações privadas e utilizar o chat somente durante ocorrências ativas.
      </Section>

      <Section title="6. Responsabilidade">
        O SOS Entregador não garante que ajuda chegará. A participação é voluntária. Não nos responsabilizamos por danos decorrentes do uso ou indisponibilidade do serviço.
      </Section>

      <Section title="7. Denúncias">
        Você pode denunciar uso indevido. Denúncias falsas podem resultar em sanções à conta denunciante.
      </Section>

      <Section title="8. Encerramento">
        Podemos encerrar ou suspender contas que violem estes termos, mediante análise do administrador.
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-1">
      <h2 className="font-semibold text-foreground">{title}</h2>
      <p className="text-muted-foreground">{children}</p>
    </div>
  );
}