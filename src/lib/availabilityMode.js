import { Capacitor, registerPlugin } from "@capacitor/core";
import { api } from "@/api/client";

// "Modo Disponível" (só no app Android): enquanto o entregador está
// Disponível, um serviço do Android mantém a localização dele em dia, com uma
// notificação fixa. Código nativo: SosLocationService / SosLocationPlugin.
const SosLocation = registerPlugin("SosLocation");

// A Google exige mostrar uma explicação antes de usar a localização assim.
const DISCLOSURE_KEY = "modo_disponivel_aviso_v1";

// Avisa o resto do app quando o botão "Disponível" muda (ex.: na tela inicial).
export const AVAILABILITY_EVENT = "sos:disponibilidade";

export const isAvailabilityModeSupported = () => Capacitor.getPlatform() === "android";

export function disclosureAccepted() {
  try { return localStorage.getItem(DISCLOSURE_KEY) === "sim"; } catch { return false; }
}

export function acceptDisclosure() {
  try { localStorage.setItem(DISCLOSURE_KEY, "sim"); } catch { /* sem armazenamento */ }
}

export function announceAvailability(value) {
  window.dispatchEvent(new CustomEvent(AVAILABILITY_EVENT, { detail: { disponibilidade: value } }));
}

// Pede a permissão de localização do Android (se ainda não tiver).
function askLocationPermission() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(false);
    navigator.geolocation.getCurrentPosition(
      () => resolve(true),
      (err) => resolve(err?.code !== 1), // 1 = permissão negada
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  });
}

/** Liga o serviço. Devolve { ok, reason }. */
export async function startAvailabilityMode() {
  if (!isAvailabilityModeSupported()) return { ok: false, reason: "nao_suportado" };
  const allowed = await askLocationPermission();
  if (!allowed) return { ok: false, reason: "sem_permissao" };
  try {
    const r = await api.functions.invoke("locationTokenCreate", {});
    const token = r?.data?.token;
    if (!token) return { ok: false, reason: "sem_codigo" };
    await SosLocation.start({
      url: String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/+$/, ""),
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
      token,
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e?.message || "erro" };
  }
}

/** Desliga o serviço e invalida o código deste celular. */
export async function stopAvailabilityMode({ revoke = true } = {}) {
  if (!isAvailabilityModeSupported()) return;
  let wasOn = false;
  try { wasOn = !!(await SosLocation.status())?.configured; } catch { /* app antigo */ }
  try { await SosLocation.stop(); } catch { /* já estava parado */ }
  if (revoke && wasOn) {
    try { await api.functions.invoke("locationTokenRevoke", {}); } catch { /* sem internet: o servidor para sozinho */ }
  }
}
