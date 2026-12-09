# SOS Entregador

Plataforma gratuita de segurança, ajuda e comunicação entre entregadores.

Este projeto é **100% independente**:

| Parte | Onde roda |
|---|---|
| Código | GitHub (este repositório) |
| Site (telas) | GitHub Pages, publicado automaticamente a cada mudança na `main` |
| Banco de dados, login, fotos e funções | [Supabase](https://supabase.com) (plano gratuito) |
| Notificações no celular | Firebase Cloud Messaging (veja `FCM_SETUP.md`) |
| E-mails para o administrador | [Resend](https://resend.com) (opcional) |

---

## Passo a passo para colocar no ar

### 1. Criar o projeto no Supabase

1. Crie uma conta em https://supabase.com e clique em **New project**.
2. Escolha um nome (ex.: `sos-entregador`), uma **senha do banco** (guarde, você vai precisar dela) e a região **South America (São Paulo)**.
3. Quando o projeto terminar de criar, anote:
   - **Project URL** e **anon public key**: em *Project Settings → API*.
   - **Project ref**: o código que aparece na URL do painel (`supabase.com/dashboard/project/<project-ref>`).
4. Crie um **Access Token** em https://supabase.com/dashboard/account/tokens.

### 2. Configurar o GitHub

No repositório, abra **Settings → Secrets and variables → Actions**.

Na aba **Secrets**, crie:

| Nome | Valor |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | o Access Token do passo 1.4 |
| `SUPABASE_DB_PASSWORD` | a senha do banco do passo 1.2 |
| `SUPABASE_PROJECT_REF` | o Project ref do passo 1.3 |

Na aba **Variables**, crie:

| Nome | Valor |
|---|---|
| `VITE_SUPABASE_URL` | Project URL (ex.: `https://abcd.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | anon public key |
| `SITE_URL` | endereço do site, ex.: `https://edilson-666.github.io/sos-entregador-v2` |

> A *anon key* é pública por natureza (ela vai dentro do site). O que protege os
> dados são as regras de acesso do banco, que já estão prontas.

### 3. Ligar o GitHub Pages

**Settings → Pages → Build and deployment → Source: GitHub Actions.**

> ⚠️ Em conta gratuita do GitHub, o Pages só funciona em repositório **público**.
> Para manter o repositório privado é preciso o plano GitHub Pro. Tornar o
> repositório público é seguro: não há nenhuma senha ou chave secreta no código.

### 4. Publicar

Abra a aba **Actions** e rode, nesta ordem (botão **Run workflow**):

1. **Atualizar backend (Supabase)**: cria todas as tabelas, regras de acesso e a função `api`.
2. **Baixar imagens do app antigo (rodar 1 vez)**: copia as ilustrações para `public/images`.
3. **Publicar site (GitHub Pages)**: compila e publica o site. Depois roda sozinho a cada mudança na `main`.

### 5. Ajustar o login no Supabase

Em **Authentication → URL Configuration**:

- **Site URL**: o endereço do site (o mesmo de `SITE_URL`).
- **Redirect URLs**: adicione `https://edilson-666.github.io/sos-entregador-v2/**`.

Em **Authentication → Emails → Templates**:

- **Confirm signup**: cole o conteúdo de `supabase/templates/confirmacao.html` (envia o código de 6 dígitos usado no cadastro).
- **Reset password**: cole o conteúdo de `supabase/templates/recuperar-senha.html`.

Em **Authentication → Providers → Email**, confira que *Email OTP Length* é **6**.

> O servidor de e-mail padrão do Supabase envia poucos e-mails por hora. Para
> produção, configure um SMTP próprio em *Authentication → Emails → SMTP Settings*
> (o Resend oferece SMTP gratuito).

**Login com Google (opcional):** em *Authentication → Providers → Google*, ative e
cole o *Client ID* e o *Client Secret* criados no Google Cloud Console. Lá, a URL de
redirecionamento autorizada é `https://<project-ref>.supabase.co/auth/v1/callback`.

### 6. Criar o administrador

1. Cadastre-se normalmente no site com o seu e-mail.
2. No Supabase, abra **SQL Editor** e rode:

```sql
update public.users set role = 'admin' where email = 'SEU-EMAIL@exemplo.com';
insert into public.app_setting (chave, valor) values ('admin_email', 'SEU-EMAIL@exemplo.com');
```

O `admin_email` define o **Administrador Principal**, que recebe os e-mails do sistema e é o único que pode excluir contas.

### 7. E-mails ao administrador (opcional)

Para receber e-mails de novas verificações e SOS, crie uma conta no Resend e, em
**Supabase → Edge Functions → Secrets**, adicione:

- `RESEND_API_KEY`: a chave do Resend.
- `EMAIL_FROM`: o remetente, ex.: `SOS Entregador <avisos@seudominio.com>`.

### 8. Notificações push (Android)

Siga o `FCM_SETUP.md`.

### 9. Publicar na Google Play

Siga o `PLAY_STORE.md`.

---

## Rodar no computador (desenvolvimento)

Requisitos: Node.js 22 e Docker.

```bash
npm install
npx supabase start               # sobe banco, login e arquivos locais
cp .env.example .env.local       # preencha com a URL e a anon key que o comando acima mostrou
npx supabase functions serve     # (em outro terminal) funções de servidor
npm run dev                      # abre o site em http://localhost:5173
```

## Como o código está organizado

```
src/                        telas do app (React + Vite + Tailwind)
src/api/client.js           conexão com o Supabase (dados, login, funções, arquivos)
supabase/migrations/        estrutura do banco (tabelas + regras de acesso)
supabase/functions/api/     funções de servidor (SOS, alertas, benefícios, admin...)
supabase/functions/_shared/ código compartilhado entre site e servidor
scripts/entities.json       definição das tabelas
scripts/generate-schema.mjs gera o SQL do banco a partir de entities.json
android/                    projeto do app Android (Capacitor)
.github/workflows/          publicação automática (site, backend, app Android)
```

### Adicionar ou mudar um campo numa tabela

1. Edite `scripts/entities.json`.
2. Crie um novo arquivo em `supabase/migrations/` com o `alter table` correspondente,
   por exemplo `20270101000000_novo_campo.sql`:
   ```sql
   alter table public.emergency_alert add column if not exists prioridade text;
   ```
3. Rode `npm run db:generate` para atualizar `supabase/functions/_shared/schema.js`.
4. Envie para a `main`: o workflow do backend aplica a migração nova sozinho.

> Campos que não existem como coluna são guardados automaticamente na coluna
> `extra` de cada tabela, então o app não quebra se um campo novo aparecer.

### Funções de servidor

O site chama todas as funções pelo mesmo endereço:

```js
await api.functions.invoke("sosNotifyNearby", { emergency_id, recipients });
```

Cada função fica em `supabase/functions/api/handlers/<nome>.ts`. Para criar uma nova,
adicione o arquivo e registre-o em `supabase/functions/api/index.ts`.
