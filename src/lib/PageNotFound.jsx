import React from "react";

// Página que aparece quando o endereço não existe no app.
export default function PageNotFound() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-red-600 flex items-center justify-center text-white font-black">SOS</div>
        <div className="space-y-3">
          <h1 className="text-2xl font-bold">Página não encontrada</h1>
          <p className="text-muted-foreground">
            Não encontramos esta página. Ela pode ter mudado de lugar ou o link está incompleto.
          </p>
        </div>
        <button
          onClick={() => { window.location.href = import.meta.env.BASE_URL; }}
          className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold"
        >
          Voltar para o início
        </button>
      </div>
    </div>
  );
}
