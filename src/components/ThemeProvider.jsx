import React, { useEffect, useRef } from "react";
import { useAuth } from "@/lib/AuthContext";
import { applyThemePreference, getLocalTheme, startSystemThemeWatcher } from "@/lib/theme";

/**
 * Aplica o tema do usuário (campo `tema`: 'claro' | 'escuro' | 'auto').
 * - Antes do login usa o fallback salvo em localStorage.
 * - Depois do carregamento do usuário, usa a preferência da conta.
 * - Em "auto", acompanha o tema do sistema operacional (mobile inclusive).
 * A preferência é individual por usuário — não afeta os demais.
 */
export default function ThemeProvider({ children }) {
  const { user } = useAuth();
  const prefRef = useRef(getLocalTheme() || "auto");

  useEffect(() => {
    // Só aplica quando há preferência definitiva (conta ou local);
    // antes disso, mantém o fallback do sistema definido em main.jsx.
    const pref = user?.tema || getLocalTheme();
    if (pref) {
      prefRef.current = pref;
      applyThemePreference(pref);
    }
  }, [user?.tema]);

  useEffect(() => {
    return startSystemThemeWatcher(() => prefRef.current);
  }, []);

  return <>{children}</>;
}