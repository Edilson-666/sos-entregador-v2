import React from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

/**
 * Moldura das páginas que abrem sem login (Política de Privacidade e Termos):
 * o link delas precisa funcionar para qualquer pessoa, inclusive a Google Play.
 */
export default function PublicPage() {
  const navigate = useNavigate();
  const canGoBack = typeof window !== "undefined" && window.history.length > 1;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          {canGoBack ? (
            <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 -ml-1 py-1 pr-2">
              <span className="text-2xl leading-none">‹</span><span className="font-bold text-sm">Voltar</span>
            </button>
          ) : <span />}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm">SOS</div>
            <span className="font-bold text-sm">SOS Entregador</span>
          </Link>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
