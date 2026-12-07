import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { useGeolocation } from "@/hooks/useGeolocation";
import AlertMap from "@/components/AlertMap";
import StatusBadge from "@/components/StatusBadge";
import { toast } from "@/components/ui/use-toast";
import { ThumbsUp, Hand, Eye, Loader2, ShieldCheck, Play, Pause, MapPin, Clock, Navigation } from "lucide-react";
import { formatDateTimeBR } from "@/lib/timezone";

function fmtDist(m) {
  if (m == null) return "—";
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

// Detalhe do alerta recebido: foto/nome/selo, mensagem, áudio, mapa (sem
// endereço residencial), distância e reações. Para o dono: estatísticas reais
// do banco e botão de encerrar.
export default function AlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { coords } = useGeolocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reacting, setReacting] = useState(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.functions.invoke("proximityAlertDetail", { id });
      setData(r?.data);
    } catch (e) {
      toast({ title: "Erro", description: e?.response?.data?.error || e.message });
      navigate("/alertas-proximidade");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const react = async (type) => {
    if (reacting || !data) return;
    setReacting(type);
    const prev = { my: data.my_reaction, likes: data.likes_count, thanks: data.thanks_count };
    // Otimista: reflete o toggle localmente durante a chamada; o servidor
    // recalcula e a resposta sobrescreve os valores reais.
    setData((d) => {
      if (!d) return d;
      const likes = d.likes_count || 0;
      const thanks = d.thanks_count || 0;
      if (d.my_reaction === type) {
        return { ...d, my_reaction: null, likes_count: type === "like" ? Math.max(0, likes - 1) : likes, thanks_count: type === "thanks" ? Math.max(0, thanks - 1) : thanks };
      }
      if (type === "like") {
        return { ...d, my_reaction: "like", likes_count: likes + 1, thanks_count: d.my_reaction === "thanks" ? Math.max(0, thanks - 1) : thanks };
      }
      return { ...d, my_reaction: "thanks", thanks_count: thanks + 1, likes_count: d.my_reaction === "like" ? Math.max(0, likes - 1) : likes };
    });
    try {
      const r = await api.functions.invoke("proximityAlertReact", { id, type });
      setData((d) => d && ({ ...d, my_reaction: r?.data?.my_reaction, likes_count: r?.data?.likes_count, thanks_count: r?.data?.thanks_count }));
    } catch (e) {
      setData((d) => d && ({ ...d, my_reaction: prev.my, likes_count: prev.likes, thanks_count: prev.thanks }));
      toast({ title: "Erro", description: e?.response?.data?.error || e.message });
    } finally { setReacting(null); }
  };

  const end = async () => {
    if (!confirm("Encerrar este alerta?")) return;
    try { await api.functions.invoke("proximityAlertEnd", { id }); toast({ title: "Alerta encerrado" }); load(); }
    catch (e) { toast({ title: "Erro", description: e.message }); }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  const a = data?.alert;
  if (!a) return null;
  const my = data.my_reaction;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-yellow-500 text-yellow-950 p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-2xl">🟡</span>
          <span className="font-bold text-lg">ALERTA DE PROXIMIDADE</span>
          <span className="ml-auto"><StatusBadge status={a.status} className="bg-yellow-900/20 text-yellow-950" /></span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {a.user_foto ? (
          <img src={a.user_foto} alt="" className="w-12 h-12 rounded-full object-cover" />
        ) : (
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center font-bold">{(a.user_name || "E")[0]}</div>
        )}
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate flex items-center gap-1">{a.user_name} {a.user_verificado && <ShieldCheck className="w-4 h-4 text-green-500" />}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDateTimeBR(a.created_date)}</p>
        </div>
      </div>

      {a.message && <p className="text-sm whitespace-pre-line rounded-2xl border border-border bg-card p-3">{a.message}</p>}

      {a.has_audio && a.audio_url && (
        <div className="rounded-2xl border border-border bg-card p-3 flex items-center gap-2">
          <button onClick={togglePlay} className="h-10 w-10 rounded-full bg-yellow-500 text-yellow-950 flex items-center justify-center active:scale-95 transition">{playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}</button>
          <span className="text-sm">Mensagem de áudio</span>
          <audio ref={audioRef} src={a.audio_url} onEnded={() => setPlaying(false)} className="hidden" />
        </div>
      )}

      {a.latitude != null && (
        <AlertMap center={[a.latitude, a.longitude]} radiusMeters={a.radius_meters} myLocation={coords ? [coords.latitude, coords.longitude] : null} />
      )}

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">Raio</p>
          <p className="font-medium">🟡 {a.radius_meters >= 1000 ? "1 km" : "500 m"}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">Distância de você</p>
          <p className="font-medium flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {fmtDist(data.my_distance)}</p>
        </div>
      </div>

      <a href={`https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`} target="_blank" rel="noreferrer" className="w-full h-11 rounded-xl bg-blue-600 text-white font-medium flex items-center justify-center gap-2 active:scale-95 transition">
        <Navigation className="w-4 h-4" /> Abrir rota no mapa
      </a>

      {!data.is_owner && a.status === "ativo" && (
        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="text-sm font-medium mb-2">Reaja ao alerta</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => react("like")} disabled={!!reacting} className={`h-11 rounded-xl border-2 text-sm font-medium flex items-center justify-center gap-2 transition ${my === "like" ? "border-yellow-500 bg-yellow-500/15" : "border-border"}`}>
              <ThumbsUp className="w-4 h-4" /> Like {data.likes_count > 0 ? data.likes_count : ""}
            </button>
            <button onClick={() => react("thanks")} disabled={!!reacting} className={`h-11 rounded-xl border-2 text-sm font-medium flex items-center justify-center gap-2 transition ${my === "thanks" ? "border-yellow-500 bg-yellow-500/15" : "border-border"}`}>
              <Hand className="w-4 h-4" /> Obrigado {data.thanks_count > 0 ? data.thanks_count : ""}
            </button>
          </div>
        </div>
      )}

      {data.is_owner && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <p className="text-sm font-medium">📊 Estatísticas</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><p className="text-2xl font-black text-yellow-600 flex items-center justify-center gap-1"><Eye className="w-4 h-4" />{a.views_count || 0}</p><p className="text-xs text-muted-foreground">visualizaram</p></div>
            <div><p className="text-2xl font-black text-yellow-600 flex items-center justify-center gap-1"><ThumbsUp className="w-4 h-4" />{a.likes_count || 0}</p><p className="text-xs text-muted-foreground">Likes</p></div>
            <div><p className="text-2xl font-black text-yellow-600 flex items-center justify-center gap-1"><Hand className="w-4 h-4" />{a.thanks_count || 0}</p><p className="text-xs text-muted-foreground">Obrigado</p></div>
          </div>
          <p className="text-xs text-muted-foreground">Notificados: {a.recipients_count || 0} entregador(es)</p>
          {a.status === "ativo" && (
            <button onClick={end} className="w-full h-10 rounded-xl border border-border text-sm font-medium hover:bg-muted">Encerrar alerta</button>
          )}
        </div>
      )}
    </div>
  );
}