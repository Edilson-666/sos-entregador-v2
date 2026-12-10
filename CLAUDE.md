# SOS Entregador: notas do projeto

App **gratuito** de segurança para motoboys/entregadores: um aperta **SOS** e os entregadores próximos recebem um **alarme** no celular.
Dono: Edilson (trabalha pelo celular Android, não é programador; responder em **português simples**, passo a passo).

## Stack
- **Frontend:** React + Vite + Tailwind (shadcn/ui) em `src/`. Rotas em `src/App.jsx`.
- **Backend:** Supabase (projeto em São Paulo, plano grátis).
  - Banco/RLS: `supabase/migrations/`.
  - Edge Function única `api`: `supabase/functions/api/`. Cada ação é um arquivo em `handlers/`, despachado por `fn` em `index.ts`.
  - Código compartilhado: `supabase/functions/_shared/` (ex.: `pushSend.ts`, envio FCM HTTP v1).
- **App Android:** Capacitor 8, appId **`com.sosentregador.app`**. A pasta `android/` é versionada.
  - Alarme nativo em `android/app/src/main/java/com/sosentregador/app/`: `SosMessagingService`, `SosAlarm`, `SosAlarmActivity`, `SosActionReceiver` e `MainActivity`.
  - Push que chega com `data.modo == "alarm"` (data-only, prioridade HIGH) toca como alarme, mesmo no silencioso, com a tela ACEITAR/RECUSAR.
- **Push:** Firebase projeto `sos-e5e9d`. As credenciais da service account ficam na tabela `public.app_setting` (`fcm_project_id`, `fcm_client_email`, `fcm_private_key`), nunca no código.
- **Site:** GitHub Pages em https://edilson-666.github.io/sos-entregador-v2/. Página pública de privacidade em `/privacidade` e termos em `/termos`.

## Fluxo de conta
- Cadastro **sem confirmação de e-mail** (`enable_confirmations = false`). A senha é criada uma vez e o app fica logado.
- O usuário fica numa **tela de espera** (`src/components/ApprovalGate.jsx`) até o admin aprovar (`status_verificacao = verificado`). `admin` e `lider_estadual` passam direto.
- Só o admin muda `role` e `status_verificacao` (trigger `protect_user_fields`).
- A aprovação também vale no servidor: função `public.is_approved()` no banco (RLS) e `_shared/approval.ts` nas funções. Mesma regra do `ApprovalGate`; mudar as três juntas.
- "Excluir minha conta" (`accountDelete`): apaga arquivos, documentos, push e login; o histórico de SOS fica sem nome e sem foto. O admin não pode se excluir por ali.
- Documentos de identidade ficam na pasta **privada** `documentos` (Storage), guardados só pelo caminho `<id>/arquivo`. Para ver: `CreateFileSignedUrl` / `PrivateImage`. Fotos de perfil, benefícios e áudios continuam na pasta pública `uploads`.
- Regras do banco (migração `..._seguranca_sos_documentos.sql`): SOS, chat e respondentes só para quem faz parte do SOS (`emergency_member`); notificações só do dono; avaliação 1 vez por SOS, e a reputação é calculada por trigger.
- Limite: 1 SOS a cada 5 min por pessoa (trigger `sos_rate_limit`). Alcance do SOS: **2 km**; se ninguém estiver nesse raio, amplia para **5 km** (`SOS_RADIUS_KM` e `SOS_RADIUS_EXTENDED_KM` em `src/lib/geo.js` e `_shared/sosRadius.ts`, mudar os dois). `sosNotifyNearby` só dispara para o dono do SOS, uma vez, com 0,5 km de folga do GPS.
- Localização: `useLocationSync` (no `AppLayout`) salva a posição ao abrir/voltar ao app e a cada 3 min com ele aberto. Localização com mais de 3 h é ignorada no SOS e nos alertas (`isLocationFresh`). Sem localização em segundo plano.
- `sosNearbyDrivers`: na tela inicial devolve só a distância; no SOS exige um SOS recente do próprio usuário e usa a posição do SOS.
- Conta aprovada já fica "Disponível" (`verificationReview`). Alerta de proximidade: 1 a cada 10 min.
- Cadastro: CPF validado e maior de 18 anos (`src/lib/validation.js`). Arquivos: máx. 10 MB; `uploads` só imagem/áudio, `documentos` só imagem.
- **Modo Disponível** (Android): com "Disponível" ligado, `SosLocationService` (serviço em primeiro plano, tipo `location`, notificação fixa) manda a posição a cada ~3 min para `locationUpdate`, usando um código por celular (`location_token`, só o hash no banco; `locationTokenCreate`/`locationTokenRevoke`). O servidor responde `{stop:true}` se a pessoa não estiver disponível/aprovada. App: `src/lib/availabilityMode.js` + `AvailabilityModeManager` (mostra a explicação exigida pela Google antes de ligar). Sem `ACCESS_BACKGROUND_LOCATION`.
- Recuperar senha: e-mail enviado pelo SMTP do Gmail `sos.entregador.brasil@gmail.com` (configurado no painel do Supabase). O link sempre abre no site (`/reset-password`), também quando pedido pelo app.
- Admin (login): `edilsonmbumba@gmail.com`. E-mail público de contato (Privacidade, loja, envio de e-mails): `sos.entregador.brasil@gmail.com`.

## GitHub Actions (`.github/workflows/`)
- `android-apk.yml`: roda a cada push no main. Gera o APK de teste (artifact `sos-entregador-debug-apk`) e, se houver o secret `ANDROID_KEYSTORE_BASE64`, o AAB assinado da Play Store (`sos-entregador-play-store`). `versionCode` = número da execução.
- `deploy-site.yml`: publica o site no Pages (Source = GitHub Actions).
- `deploy-supabase.yml`: aplica as migrations e publica a função `api`. Usa CLI fixa na 3.5.0.
- `criar-chave-android.yml`: gera a chave de upload. Já foi usado; **não rodar de novo** (a chave está nos secrets).
- Variáveis: `VITE_SUPABASE_URL` (sem `/rest/v1/`) e `VITE_SUPABASE_ANON_KEY`. Secrets: Supabase (token, senha do banco, project ref) e keystore (4 secrets).

## Imagens
`public/images/`: `home-bg.jpg` (cidade vermelha), `motoboy-mapa.jpg` (foto do motoboy) e `comunidade.jpg`.
Use sempre `${import.meta.env.BASE_URL}images/...`, que funciona no site e no app.

## Regras importantes
- **Nunca** pedir para o usuário colar senhas, tokens, chaves ou JSON de credenciais no chat. Segredos vão direto em GitHub Secrets ou no SQL do Supabase.
- **Nunca** usar a chave `service_role` no app.
- Dados pessoais de usuários (CPF, telefone, e-mail) são privados.
- Abrir PR só quando o usuário pedir. Trabalhar em branches `claude/...`.
- Depois de cada merge, conferir as Actions e passar ao usuário o link do APK **da execução certa**.
- Erro `429 Too Many Requests` no build Android é do Maven, não do código: basta rodar de novo.

## Pendências
- Confirmar no celular que a tela cheia do alarme abre (permissão do Android 14+).
- Play Console: URL de privacidade, segurança dos dados, conta de teste para revisores, declaração de tela cheia, 12 testadores por 14 dias.

## Comandos
- `npm run dev`: site local.
- `npm run build`: build web.
- `npm run lint`: lint.
- `npm run cap:sync`: build web e cópia para o Android.
