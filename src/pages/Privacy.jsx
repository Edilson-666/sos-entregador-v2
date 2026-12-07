import React from "react";
import { formatDateBR } from "@/lib/timezone";

export default function Privacy() {
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <h1 className="text-xl font-bold">Política de Privacidade</h1>
      <p className="text-muted-foreground">Última atualização: {formatDateBR(new Date())}</p>

      <Section title="1. Introdução">
        O SOS Entregador é uma ferramenta de apoio entre entregadores e não substitui serviços oficiais de emergência. Esta política descreve como tratamos seus dados em conformidade com a LGPD (Lei nº 13.709/2018).
      </Section>

      <Section title="2. Dados coletados">
        Coletamos apenas os dados necessários para o funcionamento: nome, CPF, data de nascimento, telefone, e-mail, cidade, estado, plataforma de delivery, foto, documentos de identificação e localização GPS (durante emergências ou quando disponível).
      </Section>

      <Section title="3. Uso da localização">
        Sua localização GPS é utilizada exclusivamente para: (a) encontrar entregadores próximos em caso de emergência; (b) mostrar sua posição no mapa durante uma ocorrência ativa. Você pode configurar o compartilhamento em Configurações. Não revelamos seu endereço residencial publicamente.
      </Section>

      <Section title="4. Verificação de identidade">
        Documentos e vídeo de verificação são usados apenas para validar sua identidade e são analisados pelo administrador. Não compartilhamos esses dados com outros usuários.
      </Section>

      <Section title="5. Compartilhamento">
        Durante uma emergência ativa, sua localização aproximada e tipo de ocorrência são compartilhados apenas com entregadores próximos que aceitaram ajudar. Após o encerramento, o acesso à localização é encerrado.
      </Section>

      <Section title="6. Seus direitos">
        Você pode solicitar: acesso aos seus dados, correção, portabilidade e exclusão. Utilize a opção em Configurações ou contate o suporte.
      </Section>

      <Section title="7. Segurança">
        Adotamos medidas técnicas e organizacionais para proteger seus dados, incluindo controle de acesso e registros de auditoria para ações administrativas.
      </Section>

      <Section title="8. Retenção">
        Os dados de ocorrências são mantidos para histórico e auditoria. Dados de localização em tempo real são utilizados somente durante ocorrências ativas.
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