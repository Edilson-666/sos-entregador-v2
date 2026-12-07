// Sistema global de tema (Claro / Escuro / Automático) — SOS Entregador
// Preferência salva por usuário (campo `tema` na entidade User) e espelhada
// em localStorage para aplicar antes do login e entre sessões.

const LOCAL_KEY = "sos_tema";

export function systemPrefersDark() {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

// preference: 'claro' | 'escuro' | 'auto' | undefined
export function resolveTheme(preference) {
  if (preference === "claro") return "light";
  if (preference === "escuro") return "dark";
  return systemPrefersDark() ? "dark" : "light";
}

export function applyResolvedTheme(resolved) {
  const root = document.documentElement;
  if (resolved === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function applyThemePreference(preference) {
  if (preference && preference !== "auto") localStorage.setItem(LOCAL_KEY, preference);
  else localStorage.removeItem(LOCAL_KEY);
  applyResolvedTheme(resolveTheme(preference));
}

export function getLocalTheme() {
  return localStorage.getItem(LOCAL_KEY); // 'claro' | 'escuro' | null
}

// Observa mudanças do SO e re-aplica quando a preferência é "auto".
export function startSystemThemeWatcher(getPreference) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => {
    const p = getPreference();
    if (!p || p === "auto") applyResolvedTheme(resolveTheme(p));
  };
  if (mql.addEventListener) mql.addEventListener("change", handler);
  else if (mql.addListener) mql.addListener(handler);
  return () => {
    if (mql.removeEventListener) mql.removeEventListener("change", handler);
    else if (mql.removeListener) mql.removeListener(handler);
  };
}