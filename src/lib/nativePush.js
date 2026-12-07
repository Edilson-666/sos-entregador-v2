import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { api } from "@/api/client";
import { appUrl } from "@/lib/basePath";

let initialized = false;
let registrationListener = null;
let errorListener = null;
let actionListener = null;

async function saveToken(token) {
  if (!token) return { ok: false, reason: 'token_vazio' };

  return api.functions.invoke('pushRegister', {
    endpoint: token,
    platform: 'native',
    userAgent: navigator.userAgent,
    permission: 'granted',
  });
}

async function createEmergencyChannels() {
  if (Capacitor.getPlatform() !== 'android') return;

  try {
    await PushNotifications.createChannel({
      id: 'sos_emergency',
      name: 'Emergências SOS',
      description: 'Alertas urgentes de emergência do SOS Entregador',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
      lights: true,
    });

    await PushNotifications.createChannel({
      id: 'sos_emergency_silent',
      name: 'Emergências SOS — silencioso',
      description: 'Alertas SOS sem som, mas com notificação visual',
      importance: 5,
      visibility: 1,
      vibration: false,
      lights: true,
    });
  } catch {
    // Older Android/WebView versions may not expose channels.
  }
}

export function nativePushSupported() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications');
}

export async function registerNativePush() {
  if (!nativePushSupported()) return { ok: false, reason: 'not_native' };

  try {
    if (!initialized) {
      registrationListener = await PushNotifications.addListener('registration', async (token) => {
        try {
          await saveToken(token.value);
        } catch (error) {
          console.error('[SOS] Falha ao registrar token FCM', error);
        }
      });

      errorListener = await PushNotifications.addListener('registrationError', (error) => {
        console.error('[SOS] Erro no registro FCM', error);
      });

      actionListener = await PushNotifications.addListener('pushNotificationActionPerformed', (event) => {
        const url = event?.notification?.data?.url;
        if (url) window.location.href = appUrl(url);
      });

      initialized = true;
    }

    await createEmergencyChannels();

    let permissions = await PushNotifications.checkPermissions();
    if (permissions.receive === 'prompt' || permissions.receive === 'prompt-with-rationale') {
      permissions = await PushNotifications.requestPermissions();
    }

    if (permissions.receive !== 'granted') {
      return { ok: false, reason: permissions.receive };
    }

    await PushNotifications.register();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error?.message || 'erro_nativo' };
  }
}

export async function unregisterNativePush() {
  if (!nativePushSupported()) return { ok: false, reason: 'not_native' };

  try {
    await PushNotifications.unregister();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error?.message || 'erro' };
  }
}

export async function cleanupNativePushListeners() {
  try {
    await registrationListener?.remove();
    await errorListener?.remove();
    await actionListener?.remove();
  } catch {}
  registrationListener = null;
  errorListener = null;
  actionListener = null;
  initialized = false;
}
