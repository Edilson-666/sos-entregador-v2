import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { Star } from "lucide-react";

const TAGS = ["Foi prestativo", "Chegou rapidamente", "Manteve contato", "Comportamento inadequado"];

export default function RatingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (t) => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const submit = async () => {
    setSubmitting(true);
    try {
      const alert = await api.entities.EmergencyAlert.get(id);
      const me = await api.auth.me();
      const allResponders = await api.entities.EmergencyResponder.filter({ emergency_id: id });
      const responders = allResponders.filter((r) => ["aceitou", "a_caminho", "chegou"].includes(r.status));
      // Avalia o primeiro respondente que ajudou
      if (responders.length) {
        const r = responders[0];
        await api.entities.Rating.create({
          emergency_id: id,
          evaluator_id: me.id,
          evaluated_user_id: r.user_id,
          rating,
          comment,
          tags,
        });
        // Atualiza reputação do ajudante (média simples)
        const allRatings = await api.entities.Rating.filter({ evaluated_user_id: r.user_id });
        const avg = allRatings.reduce((s, x) => s + x.rating, 0) / allRatings.length;
        await api.entities.User.update(r.user_id, { reputacao: Math.round(avg * 10) / 10 });
      }
      navigate("/historico");
    } catch (e) {
      alert("Erro: " + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-center">Avaliar ajudante</h1>
      <p className="text-sm text-muted-foreground text-center">Como foi a ajuda recebida?</p>

      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setRating(n)}>
            <Star className={`w-10 h-10 ${n <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Marcadores:</p>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((t) => (
            <button
              key={t}
              onClick={() => toggleTag(t)}
              className={`px-3 py-1.5 rounded-full text-sm border ${tags.includes(t) ? "bg-red-600 text-white border-red-600" : "border-border"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comentário (opcional)..."
        rows={3}
        className="w-full p-3 rounded-2xl border border-border bg-background text-sm"
      />

      <button
        onClick={submit}
        disabled={submitting}
        className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold disabled:opacity-40"
      >
        {submitting ? "Enviando..." : "Enviar avaliação"}
      </button>
      <button onClick={() => navigate("/historico")} className="w-full h-10 text-sm text-muted-foreground">
        Pular avaliação
      </button>
    </div>
  );
}