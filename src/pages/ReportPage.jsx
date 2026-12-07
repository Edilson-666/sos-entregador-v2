import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";

const CATEGORIES = ["Perfil falso", "Abuso", "Ameaça", "Uso indevido do SOS", "Informações falsas", "Comportamento inadequado", "Outro"];

export default function ReportPage() {
  const [category, setCategory] = useState("");
  const [reportedUserId, setReportedUserId] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const submit = async () => {
    if (!category) { alert("Selecione um motivo."); return; }
    setSubmitting(true);
    try {
      const me = await api.auth.me();
      let reportedName = "";
      if (reportedUserId) {
        const u = await api.entities.User.get(reportedUserId);
        reportedName = u.nome_completo || u.full_name;
      }
      await api.entities.Report.create({
        reporter_id: me.id,
        reporter_name: me.nome_completo || me.full_name,
        reported_user_id: reportedUserId || undefined,
        reported_user_name: reportedName,
        category,
        description,
        status: "aberta",
      });
      navigate("/perfil");
    } catch (e) {
      alert("Erro: " + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Fazer denúncia</h1>
      <p className="text-sm text-muted-foreground">Denuncie uso indevido, perfis falsos ou comportamento inadequado. Sua denúncia será analisada pelo administrador.</p>

      <div className="space-y-2">
        <p className="text-sm font-medium">Motivo:</p>
        <div className="space-y-2">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCategory(c)} className={`w-full flex items-center gap-3 text-left p-3 rounded-xl border-2 text-sm transition ${category === c ? "border-red-600 bg-red-600/15 text-red-400" : "border-border bg-background hover:bg-muted"}`}>
              <span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${category === c ? "border-red-600 bg-red-600" : "border-muted-foreground/50"}`}>
                {category === c && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
              <span className={category === c ? "font-medium" : ""}>{c}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">ID do usuário denunciado (opcional):</p>
        <input value={reportedUserId} onChange={(e) => setReportedUserId(e.target.value)} placeholder="Cole o ID do usuário..." className="w-full h-10 px-3 rounded-xl border border-border text-sm" />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Descrição:</p>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Descreva o ocorrido..." className="w-full p-3 rounded-xl border border-border text-sm" />
      </div>

      <button onClick={submit} disabled={submitting} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold disabled:opacity-40">
        {submitting ? "Enviando..." : "Enviar denúncia"}
      </button>
    </div>
  );
}