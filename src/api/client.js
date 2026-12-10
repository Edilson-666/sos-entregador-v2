// Cliente do SOS Entregador: dados, login, funções de servidor e arquivos,
// tudo sobre o Supabase.
import { createClient } from "@supabase/supabase-js";
import { createEntities, fromRow } from "@shared/entities.js";
import { Capacitor } from "@capacitor/core";
import { appUrl } from "@/lib/basePath";

// Guarda o "#..." original antes que o Supabase o consuma (link de recuperação de senha).
export const initialHash = typeof window !== "undefined" ? window.location.hash : "";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("[SOS] Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README).");
}

export const supabase = createClient(SUPABASE_URL || "http://localhost:54321", SUPABASE_ANON_KEY || "missing", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

const absolute = (path) => new URL(appUrl(path || "/"), window.location.origin).toString();

// Site público. No app Android o endereço é "https://localhost", que não abre a
// partir de um e-mail: o link de troca de senha precisa apontar para o site.
const PUBLIC_SITE_URL = "https://edilson-666.github.io/sos-entregador-v2";
const publicUrl = (path) =>
  Capacitor.isNativePlatform() ? `${PUBLIC_SITE_URL}${path}` : absolute(path);

function authError(error, fallback) {
  const map = {
    "Invalid login credentials": "E-mail ou senha inválidos",
    "Email not confirmed": "Confirme seu e-mail antes de entrar",
    "User already registered": "Este e-mail já está cadastrado",
    "Token has expired or is invalid": "Código inválido ou expirado",
  };
  const err = new Error(map[error?.message] || error?.message || fallback);
  err.status = error?.status;
  return err;
}

export const PRIVATE_BUCKET = "documentos";

async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.user?.id || null;
}

const auth = {
  async me() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const err = new Error("Não autenticado");
      err.status = 401;
      throw err;
    }
    const { data, error } = await supabase.from("users").select("*").eq("id", session.user.id).maybeSingle();
    if (error) throw authError(error, "Falha ao carregar o perfil");
    if (!data) return { id: session.user.id, email: session.user.email, role: "user" };
    return fromRow(data);
  },

  async isAuthenticated() {
    return !!(await currentUserId());
  },

  async loginViaEmailPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw authError(error, "E-mail ou senha inválidos");
    return data;
  },

  async loginWithProvider(provider, returnTo = "/") {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: absolute(returnTo) },
    });
    if (error) throw authError(error, "Falha no login");
  },

  // Cadastro: o Supabase envia um e-mail com o código de 6 dígitos.
  async register({ email, password }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: absolute("/") },
    });
    if (error) throw authError(error, "Falha no cadastro");
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error("Este e-mail já está cadastrado");
    }
    return data;
  },

  async verifyOtp({ email, otpCode }) {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: "signup" });
    if (error) throw authError(error, "Código inválido");
    return { access_token: data?.session?.access_token, user: data?.user };
  },

  async resendOtp(email) {
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) throw authError(error, "Falha ao reenviar o código");
  },

  // A sessão já é gravada pelo Supabase; mantido por compatibilidade.
  setToken() {},

  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: publicUrl("/reset-password"),
    });
    if (error) throw authError(error, "Falha ao enviar o e-mail");
  },

  // resetToken = token_hash enviado no link do e-mail (veja o README).
  async resetPassword({ resetToken, newPassword }) {
    if (resetToken && resetToken !== "session") {
      const { error } = await supabase.auth.verifyOtp({ token_hash: resetToken, type: "recovery" });
      if (error) throw authError(error, "Link inválido ou expirado");
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw authError(error, "Falha ao alterar a senha");
  },

  async updateMe(data) {
    const id = await currentUserId();
    if (!id) throw new Error("Não autenticado");
    return entities.User.update(id, data);
  },

  async logout(redirectUrl) {
    // Desliga o "modo Disponível" deste celular antes de sair da conta.
    try {
      const { stopAvailabilityMode } = await import("@/lib/availabilityMode");
      await stopAvailabilityMode();
    } catch { /* segue saindo */ }
    await supabase.auth.signOut().catch(() => {});
    if (redirectUrl !== undefined) window.location.href = appUrl("/login");
  },

  redirectToLogin(returnTo) {
    const target = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
    window.location.href = appUrl(`/login${target}`);
  },
};

const entities = createEntities(supabase);

const functions = {
  // Mesmo formato de antes: resolve { data }, e em erro lança com e.response.data.error.
  async invoke(name, payload = {}) {
    const { data, error } = await supabase.functions.invoke("api", { body: { fn: name, payload } });
    if (error) {
      let body = {};
      try { body = await error.context?.json?.(); } catch { /* sem corpo */ }
      const message = body?.error || error.message || "Erro no servidor";
      const err = new Error(message);
      err.status = error.context?.status;
      err.response = { status: err.status, data: body || { error: message } };
      throw err;
    }
    return { data, status: 200 };
  },
};

const integrations = {
  Core: {
    // Envia um arquivo para o armazenamento e devolve a URL pública.
    async UploadFile({ file }) {
      const uid = (await currentUserId()) || "anon";
      const ext = (file?.name?.split(".").pop() || file?.type?.split("/").pop() || "bin").toLowerCase();
      const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("uploads").upload(path, file, {
        contentType: file?.type || undefined,
        upsert: false,
      });
      if (error) throw new Error(error.message || "Falha ao enviar o arquivo");
      const { data } = supabase.storage.from("uploads").getPublicUrl(path);
      return { file_url: data.publicUrl };
    },
    // Documentos de identidade: pasta PRIVADA. Devolve só o caminho do arquivo;
    // para ver, use CreateFileSignedUrl (só o dono e o admin conseguem).
    async UploadPrivateFile({ file }) {
      const uid = await currentUserId();
      if (!uid) throw new Error("Faça login para enviar arquivos");
      const ext = (file?.name?.split(".").pop() || file?.type?.split("/").pop() || "bin").toLowerCase();
      const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from(PRIVATE_BUCKET).upload(path, file, {
        contentType: file?.type || undefined,
        upsert: false,
      });
      if (error) throw new Error(error.message || "Falha ao enviar o arquivo");
      return { file_path: path };
    },
    // Link temporário (1 hora) para abrir um documento da pasta privada.
    async CreateFileSignedUrl({ path, expiresIn = 3600 }) {
      const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).createSignedUrl(path, expiresIn);
      if (error) throw new Error(error.message || "Não foi possível abrir o arquivo");
      return { signed_url: data.signedUrl };
    },
  },
};

export const api = { auth, entities, functions, integrations, supabase };
export default api;
