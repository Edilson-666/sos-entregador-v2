# Publicar o SOS Entregador na Google Play

O app Android fica na pasta `android/` (Capacitor). O GitHub compila tudo sozinho
no workflow **Build Android (APK e Play Store)**, a cada mudança na `main` ou pelo
botão **Run workflow**.

## 1. Criar a chave de upload (uma vez só)

A Google Play só aceita apps assinados com uma chave sua.

1. Confira que o repositório está **privado** (o workflow recusa rodar em repositório público).
2. **Actions → Criar chave de upload da Play Store (rodar 1 vez) → Run workflow.**
3. Quando terminar, abra a execução e baixe o artefato
   `chave-play-store-GUARDE-EM-LOCAL-SEGURO` (fica disponível por 1 dia).
4. **Guarde a pasta num lugar seguro** (pendrive, Google Drive pessoal). Nunca mande por WhatsApp, e-mail ou chat.
5. Em **Settings → Secrets and variables → Actions → Secrets**, crie 4 Secrets.
   O nome é o nome de cada arquivo `.txt` e o valor é o conteúdo dele:
   `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
6. Apague o artefato no GitHub (na página da execução, ícone de lixeira).

> A Play Store usa o **Play App Signing**: a Google guarda a chave final do app e
> a sua é só a chave de *upload*. Se você perder a sua, dá para pedir uma nova à
> Google no Play Console, sem perder o app.

## 2. Gerar o arquivo para a loja

**Actions → Build Android (APK e Play Store) → Run workflow.** Em "Versão",
coloque o número que aparece na loja (ex.: `1.0.0`; depois `1.0.1`, `1.1.0`...).

No fim da execução, em **Artifacts**:

- `sos-entregador-play-store`: o arquivo `.aab` para enviar à Play Store.
- `sos-entregador-debug-apk`: APK para instalar direto no celular e testar.

Os dois vêm dentro de um `.zip`: extraia antes de usar.

> O app só conecta ao servidor se as Variables `VITE_SUPABASE_URL` e
> `VITE_SUPABASE_ANON_KEY` existirem no GitHub (veja o README). Envie à loja só
> um build feito depois de configurar o Supabase.

## 3. Criar o app no Play Console

1. https://play.google.com/console → **Criar app**.
   Nome: `SOS Entregador`, idioma Português (Brasil), **App**, **Gratuito**.
2. **Testar e lançar → Teste interno → Criar nova versão** → envie o `.aab`.
   Aceite o **Play App Signing** quando aparecer.
3. Preencha **Painel → Configurar o app**:

| Item | O que colocar |
|---|---|
| Política de privacidade | link público de uma página com a política (obrigatório: o app usa localização, e-mail e fotos) |
| Acesso ao app | o app exige login: crie uma conta de teste e informe e-mail e senha para a Google revisar |
| Anúncios | Não |
| Classificação do conteúdo | responda o questionário |
| Público-alvo | 18 anos ou mais |
| Segurança dos dados | coleta: localização aproximada e precisa, nome, e-mail, telefone, fotos, ID do dispositivo (notificações). Tudo criptografado em trânsito; o usuário pode pedir exclusão da conta |
| Ficha da loja | ícone `loja-play-store/icone-512.png`, banner `loja-play-store/banner-1024x500.png`, pelo menos 2 capturas de tela do celular, descrição curta e completa |

4. **Contas pessoais novas:** antes de publicar para todos, a Google exige um
   **teste fechado com pelo menos 12 testadores durante 14 dias seguidos**.
   Crie a faixa **Teste fechado**, adicione os e-mails dos testadores e mande o
   link de convite para eles. Depois dos 14 dias, peça o acesso à produção.

## Observações

- **Localização:** o app pede a localização só com ele aberto. Não há localização em
  segundo plano, então não é preciso a declaração especial da Google.
- **Login com Google:** fica escondido no aplicativo, porque o Google bloqueia esse login
  dentro de apps feitos com WebView. No app, o login é por e-mail e senha.
- **Assinatura paga:** se o app cobrar por algo digital, a Google exige o Google Play
  Billing. Hoje o pagamento é só simulado: resolva isso antes de cobrar pelo app.
- **Mudar ícone:** os arquivos ficam em `android/app/src/main/res/mipmap-*` e `drawable*/splash.png`.
