// @ts-nocheck — código portado do app original (JavaScript sem tipos).
// Native Android push only: Firebase Cloud Messaging (FCM).
// Runs SERVER-SIDE only. Firebase service-account credentials live in AppSetting
// and are never exposed to the frontend.

let fcmCache = null;

async function getSettings(app) {
  return app.asServiceRole.entities.AppSetting.list("-created_date", 200);
}

async function getFcmConfig(app) {
  if (fcmCache) return fcmCache;
  const settings = await getSettings(app);
  const get = (k) => settings.find((s) => s.chave === k)?.valor;
  fcmCache = {
    projectId: get("fcm_project_id"),
    clientEmail: get("fcm_client_email"),
    privateKey: get("fcm_private_key"),
  };
  return fcmCache;
}

function base64UrlEncode(value) {
  const bytes = value instanceof Uint8Array ? value : new TextEncoder().encode(value);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem) {
  const base64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function createGoogleAccessToken(config) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(JSON.stringify({
    iss: config.clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(config.privateKey.replace(/\\n/g, "\n")),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64UrlEncode(new Uint8Array(signature))}`,
    }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) {
    throw new Error(body.error_description || body.error || `OAuth HTTP ${response.status}`);
  }
  return body.access_token;
}

async function sendNativeFcm(app, device, payload, urgency) {
  const config = await getFcmConfig(app);
  if (!config.projectId || !config.clientEmail || !config.privateKey) {
    throw new Error("FCM não configurado");
  }

  if (device.platform !== "native") {
    throw new Error("Dispositivo não é nativo Android");
  }

  const accessToken = await createGoogleAccessToken(config);
  const data = {};
  for (const [key, value] of Object.entries(payload?.data || {})) {
    if (value !== undefined && value !== null) data[key] = String(value);
  }

  // Modo alarme (SOS): mensagem só de dados, com prioridade alta. Quem monta a
  // notificação é o próprio app Android (SosMessagingService), que toca como
  // despertador e abre a tela com ACEITAR / RECUSAR, mesmo com o app fechado.
  if (data.modo === "alarm") {
    data.title = String(payload?.title || "🚨 SOS — Motoboy precisando de ajuda");
    data.body = String(payload?.body || "Um entregador perto de você precisa de ajuda.");
    const alarmMessage = {
      message: {
        token: device.endpoint,
        data,
        android: { priority: "HIGH", ttl: "120s" },
      },
    };
    return await postFcm(config, accessToken, alarmMessage);
  }

  const channelId = data.channel || "sos_emergency";
  const soundEnabled = data.sound !== "false";
  const vibrationEnabled = data.vibration !== "false";
  const message = {
    message: {
      token: device.endpoint,
      notification: {
        title: payload?.title || "SOS Entregador",
        body: payload?.body || "Novo alerta de emergência.",
      },
      data,
      android: {
        priority: urgency === "high" ? "HIGH" : "NORMAL",
        notification: {
          channel_id: channelId,
          ...(soundEnabled ? { sound: "default" } : {}),
          default_vibrate_timings: vibrationEnabled,
          visibility: "PUBLIC",
        },
      },
    },
  };

  return await postFcm(config, accessToken, message);
}

async function postFcm(config, accessToken, message) {
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/messages:send`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify(message),
    },
  );

  const responseText = await response.text();
  let responseBody = {};
  try { responseBody = JSON.parse(responseText); } catch {}

  if (!response.ok) {
    const error = responseBody?.error;
    const details = error?.details?.map((d) => d?.errorCode).filter(Boolean).join(", ");
    const messageText = error?.message || responseText || `FCM HTTP ${response.status}`;
    const err = new Error(details ? `${messageText} (${details})` : messageText);
    err.status = response.status;
    err.fcmCode = details;
    throw err;
  }

  return responseBody;
}

async function logPush(app, info, doLog) {
  if (doLog === false) return;
  try {
    await app.asServiceRole.entities.PushLog.create({
      push_type: info.pushType,
      user_id: info.userId,
      device_id: info.deviceId || null,
      emergency_id: info.emergencyId || null,
      regional_alert_id: info.regionalAlertId || null,
      proximity_alert_id: info.alertId || null,
      title: info.title || "",
      status: info.status,
      channel: info.channel || "native",
      error: info.error || null,
      delivered: info.delivered || false,
      opened: false,
      accepted: false,
      ignored: false,
    });
  } catch {}
}

export async function sendPush(app, { recipientIds, payload, pushType, emergencyId, regionalAlertId, alertId, log = true, urgency = "normal", logTitle }) {
  const results = [];

  for (const uid of recipientIds || []) {
    const devices = await app.asServiceRole.entities.PushDevice.filter({ user_id: uid, active: true });
    const nativeDevices = devices.filter((d) => d.platform === "native");

    if (!nativeDevices.length) {
      await logPush(app, {
        pushType,
        userId: uid,
        status: "sem_dispositivo",
        title: logTitle || (typeof payload === "object" ? payload?.title : "") || "",
        emergencyId,
        regionalAlertId,
        alertId,
      }, log);
      results.push({ uid, ok: false, reason: "sem_dispositivo_nativo" });
      continue;
    }

    for (const d of nativeDevices) {
      let p = typeof payload === "function" ? await payload(uid, d) : payload;
      try {
        const user = await app.asServiceRole.entities.User.get(uid);
        const soundEnabled = user?.receber_som_notificacoes !== false;
        const vibrationEnabled = user?.vibrar_notificacoes !== false;
        const baseData = p?.data || {};
        const requestedChannel = baseData.channel || "sos_emergency";
        p = {
          ...p,
          data: {
            ...baseData,
            channel: requestedChannel === "sos_emergency" && !soundEnabled ? "sos_emergency_silent" : requestedChannel,
            sound: String(soundEnabled),
            vibration: String(vibrationEnabled),
          },
        };

        await sendNativeFcm(app, d, p, urgency);
        await logPush(app, {
          pushType,
          userId: uid,
          deviceId: d.id,
          status: "enviado",
          channel: "native",
          title: p.title,
          emergencyId,
          regionalAlertId,
          alertId,
          delivered: true,
        }, log);
        results.push({ uid, ok: true, channel: "native" });
      } catch (e) {
        const msg = e.message || String(e);
        const dead = /UNREGISTERED|INVALID_ARGUMENT.*token|not a valid fcm registration token/i.test(msg);
        if (dead) await app.asServiceRole.entities.PushDevice.update(d.id, { active: false });
        await logPush(app, {
          pushType,
          userId: uid,
          deviceId: d.id,
          status: "falha",
          channel: "native",
          error: msg,
          title: p.title,
          emergencyId,
          regionalAlertId,
          alertId,
        }, log);
        results.push({ uid, ok: false, error: msg, channel: "native" });
      }
    }
  }

  return results;
}
