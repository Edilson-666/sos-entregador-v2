# Configuração do FCM — SOS Entregador

O APK usa Capacitor + Firebase Cloud Messaging (FCM) para receber notificações nativas no Android.

## 1. Firebase Android

No Firebase Console:

1. Abra o projeto Firebase do SOS Entregador.
2. Adicione um aplicativo Android.
3. Use exatamente este package name:
   o mesmo `appId` de `capacitor.config.ts`
4. Baixe `google-services.json`.
5. No GitHub, crie o secret de Actions:
   `FIREBASE_GOOGLE_SERVICES_JSON_BASE64`
6. Gere o Base64 do arquivo `google-services.json` e coloque o resultado nesse secret.

O arquivo fica em `firebase/google-services.json`; o workflow `.github/workflows/android-apk.yml` o copia para o app Android durante a compilação.

## 2. Credencial do servidor para enviar FCM

No Firebase/Google Cloud, crie uma Service Account com permissão para enviar mensagens do Firebase Cloud Messaging e gere uma chave JSON.

No Supabase, abra **SQL Editor** e grave os três valores do JSON da Service Account
na tabela `app_setting` (só administradores e o servidor conseguem lê-la):

```sql
insert into public.app_setting (chave, valor) values
  ('fcm_project_id',   'valor do campo project_id'),
  ('fcm_client_email', 'valor do campo client_email'),
  ('fcm_private_key',  'valor do campo private_key (com os \n, como vem no JSON)');
```

Não coloque a chave privada no frontend, GitHub público ou código-fonte.

## 3. O que acontece depois

O APK registra o token FCM do celular e grava esse token na tabela `push_device` com `platform: native`.

Quando um SOS é enviado, o backend envia diretamente para o token FCM usando prioridade alta. O Android recebe a notificação mesmo com o aplicativo em segundo plano ou fechado, respeitando as configurações de notificações e bateria do aparelho.

## 4. Build

Abra Actions → Build Android (APK e Play Store) → Run workflow. Para a Play Store, veja `PLAY_STORE.md`.

O arquivo gerado fica no artefato `sos-entregador-debug-apk`.
