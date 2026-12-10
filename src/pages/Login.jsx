import React, { useState } from "react";
import { translateAuthError } from "@/lib/authErrors";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { appUrl } from "@/lib/basePath";
import { Mail, Lock, Loader2, Shield } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import { safeReturnTo } from "@/lib/authReturnTo";
import { Capacitor } from "@capacitor/core";

// No aplicativo, o Google bloqueia o login dentro do app (WebView) e o retorno
// não voltaria para o app: o botão aparece só no site.
const SHOW_GOOGLE_LOGIN = !Capacitor.isNativePlatform();

const HERO_URL = `${import.meta.env.BASE_URL}images/motoboy-mapa.jpg`;

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Post-login destination (e.g. the MCP OAuth consent page sends users here
  // with returnTo so the grant flow can resume). Same-origin paths only.
  const returnTo = safeReturnTo();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.loginViaEmailPassword(email.trim(), password);
      // Confere se o perfil carrega antes de sair da tela: se falhar, o app
      // voltaria para o login sem dizer nada.
      try {
        await api.auth.me();
      } catch (profileErr) {
        throw new Error(`Login feito, mas o perfil não carregou: ${profileErr.message || "erro desconhecido"}`);
      }
      window.location.href = appUrl(returnTo);
    } catch (err) {
      setError(translateAuthError(err, "E-mail ou senha inválidos."));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    api.auth.loginWithProvider("google", returnTo);
  };

  return (
    <div className="relative isolate min-h-[100dvh] w-full overflow-hidden bg-background text-foreground flex flex-col" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* Glow + ilustração (apenas no dark — conceito noturno) */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 hidden dark:block">
          <img src={HERO_URL} alt="" className="w-full h-full object-cover object-[72%_center] opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/70 to-black" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[120%] h-72 bg-[radial-gradient(ellipse_at_center,rgba(255,45,45,0.32),transparent_60%)] blur-2xl" />
        </div>
        {/* Acento vermelho também no light, mais discreto */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[120%] h-64 bg-[radial-gradient(ellipse_at_center,rgba(255,45,45,0.10),transparent_60%)] blur-2xl dark:hidden" />
      </div>

      {/* Topo — logo */}
      <header className="flex flex-col items-center pt-12 sm:pt-16">
        <div className="flex items-center gap-2.5">
          <div className="relative w-14 h-14 rounded-2xl bg-red-600 flex items-center justify-center shadow-[0_0_30px_rgba(255,45,45,0.5)]">
            <span className="text-white font-black text-lg tracking-tighter">SOS</span>
            <span className="absolute -inset-1 rounded-2xl border border-red-500/40 animate-pulse" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-xl font-black tracking-tight">SOS</span>
            <span className="text-xl font-black tracking-tight text-red-600">ENTREGADOR</span>
          </div>
        </div>
        <p className="mt-3 text-xs font-medium tracking-[0.2em] uppercase text-muted-foreground">Rede de proteção entre entregadores</p>
      </header>

      {/* Formulário */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border bg-card border-border p-6 sm:p-8 shadow-2xl dark:bg-white/[0.04] dark:border-white/10 backdrop-blur-sm">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight">Bem-vindo de volta</h1>
              <p className="text-sm text-muted-foreground mt-1">Entre na sua conta para continuar</p>
            </div>

            {SHOW_GOOGLE_LOGIN && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  className="w-full h-12 rounded-xl border border-border bg-background text-sm font-medium flex items-center justify-center gap-2.5 transition hover:bg-muted dark:bg-white/5 dark:border-white/15 dark:hover:bg-white/10"
                >
                  <GoogleIcon className="w-5 h-5" />
                  Continuar com Google
                </button>

                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border dark:border-white/10" /></div>
                  <div className="relative flex justify-center"><span className="bg-card dark:bg-white/[0.04] px-3 text-xs uppercase tracking-wider text-muted-foreground">ou</span></div>
                </div>
              </>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-sm text-red-500 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-red-500" /> E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="voce@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 pl-11 pr-3 rounded-xl bg-background border border-border text-foreground text-sm outline-none transition placeholder:text-muted-foreground focus:border-red-500 focus:ring-2 focus:ring-red-500/30 dark:bg-white/5 dark:border-white/10 dark:placeholder:text-white/40"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-red-500" /> Senha</label>
                  <Link to="/forgot-password" className="text-xs text-red-500 hover:underline font-medium">Esqueci minha senha</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-12 pl-11 pr-3 rounded-xl bg-background border border-border text-foreground text-sm outline-none transition placeholder:text-muted-foreground focus:border-red-500 focus:ring-2 focus:ring-red-500/30 dark:bg-white/5 dark:border-white/10 dark:placeholder:text-white/40"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 rounded-xl bg-red-600 text-white font-bold text-base flex items-center justify-center gap-2 transition hover:bg-red-700 active:scale-[0.99] disabled:opacity-60 shadow-[0_8px_30px_rgba(255,45,45,0.35)]"
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Entrando...</>
                ) : (
                  "ENTRAR"
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-border dark:border-white/10 text-center">
              <p className="text-sm text-muted-foreground">Ainda não tem uma conta?</p>
              <Link
                to={"/register" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
                className="mt-2 w-full h-12 inline-flex items-center justify-center rounded-xl border-2 border-red-600 text-red-600 dark:text-red-500 font-bold text-sm transition hover:bg-red-600 hover:text-white"
              >
                Criar minha conta
              </Link>
            </div>
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="w-3.5 h-3.5 text-red-500" /> Comunidade de entregadores. Segurança em primeiro lugar.
          </p>
        </div>
      </main>
    </div>
  );
}