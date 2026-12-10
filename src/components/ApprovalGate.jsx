import React, { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Clock, FileText, LogOut, RefreshCw, XCircle } from "lucide-react";
import { api } from "@/api/client";
import { useAuth } from "@/lib/AuthContext";

// Tela que quem ainda não foi aprovado pode abrir: enviar documentos.
// (Termos e Política de Privacidade são públicas e ficam fora deste filtro.)
const BG_URL = `${import.meta.env.BASE_URL}images/home-bg.jpg`;

const ALLOWED_WHILE_PENDING = ["/verificacao"];

const isApproved = (u) =>
  u?.role === "admin" || u?.role === "lider_estadual" || u?.status_verificacao === "verificado";

/**
 * Só deixa usar o app depois que o administrador aprova a verificação.
 * Antes disso, mostra uma tela de espera (ou leva para o envio de documentos).
 */
export default function ApprovalGate() {
  const { user, logout, checkUserAuth } = useAuth();
  const location = useLocation();
  const [fresh, setFresh] = useState(null);
  const [checking, setChecking] = useState(false);

  const current = fresh || user;
  const approved = isApproved(current);
  const allowed = ALLOWED_WHILE_PENDING.some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
  );

  const refresh = async () => {
    setChecking(true);
    try {
      const me = await api.auth.me();
      setFresh(me);
      // Aprovado: atualiza o usuário do app inteiro (menus, painel de admin...).
      if (isApproved(me)) checkUserAuth();
    } catch {
      // Mantém o que já tinha; o botão pode ser tocado de novo.
    } finally {
      setChecking(false);
    }
  };

  // O status pode ter mudado (documentos enviados, aprovação): confere de novo
  // sempre que a pessoa cai na tela de espera.
  useEffect(() => {
    if (!isApproved(user)) refresh();
  }, [user, location.pathname]);

  if (approved || allowed) return <Outlet />;

  const status = current?.status_verificacao || "pendente";

  let icon, title, body, action;
  if (status === "em_analise") {
    icon = <Clock className="w-12 h-12 text-blue-400" />;
    title = "Aguardando aprovação";
    body = "Recebemos seu cadastro e seus documentos. O administrador vai analisar e você será avisado quando for aprovado.";
  } else if (status === "reprovado") {
    icon = <XCircle className="w-12 h-12 text-red-400" />;
    title = "Cadastro não aprovado";
    body = current?.motivo_reprovacao
      ? `Motivo: ${current.motivo_reprovacao}. Corrija e envie de novo.`
      : "Seu cadastro não foi aprovado. Corrija seus dados e envie de novo.";
    action = { to: "/verificacao", label: "Enviar documentos de novo" };
  } else {
    icon = <FileText className="w-12 h-12 text-amber-400" />;
    title = "Falta enviar seus documentos";
    body = "Para usar o SOS Entregador, envie seus documentos. Depois o administrador analisa e aprova seu cadastro.";
    action = { to: "/verificacao", label: "Enviar documentos" };
  }

  return (
    <div
      className="relative min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center bg-background overflow-hidden"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="pointer-events-none absolute inset-0 hidden dark:block">
        <img src={BG_URL} alt="" className="w-full h-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/70 to-black/90" />
      </div>
      <div className="relative flex flex-col items-center w-full">
      <div className="w-14 h-14 rounded-2xl bg-red-600 flex items-center justify-center text-white font-black mb-8">SOS</div>
      {icon}
      <h1 className="text-2xl font-bold mt-4">{title}</h1>
      <p className="text-muted-foreground mt-3 max-w-sm">{body}</p>

      <div className="w-full max-w-sm mt-8 space-y-3">
        {action && (
          <Link to={action.to} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center">
            {action.label}
          </Link>
        )}
        <button
          type="button"
          onClick={refresh}
          disabled={checking}
          className="w-full h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
          {checking ? "Verificando..." : "Já fui aprovado? Atualizar"}
        </button>
        <button
          type="button"
          onClick={() => logout()}
          className="w-full h-10 text-sm text-muted-foreground flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" /> Sair da conta
        </button>
      </div>
      </div>
    </div>
  );
}
