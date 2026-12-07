import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { useGeolocation } from "@/hooks/useGeolocation";
import { toast } from "@/components/ui/use-toast";
import { Mic, Square, Play, Pause, Trash2, Send, Loader2, MapPin } from "lucide-react";

// Criação de alerta de proximidade: texto e/ou áudio (MediaRecorder) + raio
// (500m/1km) usando a localização atual. Áudio é gravado, enviado via UploadFile
// e enviado ao backend junto com a localização validada.
export default function AlertCreate() {
  const navigate = useNavigate();
  const { coords, error, request } = useGeolocation();
  const [message, setMessage] = useState("");
  const [radius, setRadius] = useState(500);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [recSecs, setRecSecs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const mediaRef = useRef(null);
  const audioRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => { request(); }, []);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        try {
          const { file_url } = await api.integrations.Core.UploadFile({ file: new File([blob], "alerta.webm", { type: "audio/webm" }) });
          setAudioUrl(file_url);
        } catch (e) {
          toast({ title: "Falha no upload do áudio", description: e.message });
        }
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
      setRecSecs(0);
      timerRef.current = setInterval(() => setRecSecs((s) => s + 1), 1000);
    } catch (e) {
      toast({ title: "Microfone negado", description: e.message || "Permita o acesso ao microfone." });
    }
  };

  const stopRec = () => {
    if (mediaRef.current && mediaRef.current.state !== "inactive") mediaRef.current.stop();
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const clearAudio = () => {
    setAudioUrl(null);
    if (audioRef.current) { audioRef.current.pause(); }
    setPlaying(false);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  const submit = async () => {
    if (!coords) { toast({ title: "Localização necessária", description: "Ative o GPS para enviar o alerta." }); request(); return; }
    if (!message.trim() && !audioUrl) { toast({ title: "Envie um texto ou áudio." }); return; }
    setSubmitting(true);
    try {
      const r = await api.functions.invoke("proximityAlertCreate", {
        message: message.trim(),
        audio_url: audioUrl,
        latitude: coords.latitude,
        longitude: coords.longitude,
        radius_meters: radius,
      });
      toast({ title: "Alerta enviado ✅", description: `${r?.data?.recipients_count || 0} entregador(es) próximo(s) notificado(s).` });
      navigate("/alerta-proximidade/" + r.data.id);
    } catch (e) {
      toast({ title: "Erro ao enviar", description: e?.response?.data?.error || e.message });
    } finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold flex items-center gap-2">🟡 Novo alerta</h1>
      <div className="rounded-2xl bg-yellow-500/10 border border-yellow-500/30 p-3 text-xs">
        <span className="font-medium text-yellow-700 dark:text-yellow-300">Aviso</span>
        <span className="text-muted-foreground"> para entregadores próximos. Para emergência, use o SOS 🔴.</span>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
        <div>
          <label className="text-sm font-medium">✍️ Mensagem</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} placeholder="⚠️ Cuidado nessa região. Acabei de ver uma situação suspeita próximo ao mercado." className="mt-1 w-full rounded-xl bg-background border border-input p-3 text-sm resize-none" />
          <p className="text-xs text-muted-foreground text-right">{message.length}/1000</p>
        </div>

        <div>
          <label className="text-sm font-medium">🎤 Áudio</label>
          {!audioUrl ? (
            <div className="mt-1 flex items-center gap-2">
              {!recording ? (
                <button onClick={startRec} className="h-11 px-4 rounded-xl bg-yellow-500 text-yellow-950 font-medium flex items-center gap-2 active:scale-95 transition"><Mic className="w-4 h-4" /> Gravar</button>
              ) : (
                <button onClick={stopRec} className="h-11 px-4 rounded-xl bg-red-600 text-white font-medium flex items-center gap-2 animate-pulse"><Square className="w-4 h-4" /> Parar ({recSecs}s)</button>
              )}
              {recording && <span className="text-xs text-red-500">Gravando...</span>}
            </div>
          ) : (
            <div className="mt-1 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={togglePlay} className="h-10 px-4 rounded-xl border border-border text-sm font-medium flex items-center gap-2">{playing ? <><Pause className="w-4 h-4" /> Pausar</> : <><Play className="w-4 h-4" /> Ouvir</>}</button>
                <button onClick={() => { clearAudio(); }} className="h-10 px-4 rounded-xl border border-border text-sm font-medium flex items-center gap-2 text-red-500"><Trash2 className="w-4 h-4" /> Apagar</button>
                <button onClick={startRec} className="h-10 px-4 rounded-xl border border-border text-sm font-medium flex items-center gap-2"><Mic className="w-4 h-4" /> Gravar novamente</button>
                <span className="text-xs text-green-500">Áudio pronto</span>
              </div>
              <audio ref={audioRef} src={audioUrl} onEnded={() => setPlaying(false)} className="hidden" />
            </div>
          )}
        </div>

        <div>
          <label className="text-sm font-medium">📍 Raio do alerta</label>
          <div className="grid grid-cols-2 gap-2 mt-1">
            {[500, 1000].map((r) => (
              <button key={r} onClick={() => setRadius(r)} className={`h-11 rounded-xl border-2 text-sm font-medium transition ${radius === r ? "border-yellow-500 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300" : "border-border"}`}>
                🟡 {r >= 1000 ? "1 km" : "500 m"}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" />
          {error ? "Ative a localização para enviar." : coords ? `Localização obtida (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})` : "Obtendo localização..."}
        </div>

        <button onClick={submit} disabled={submitting || (!message.trim() && !audioUrl)} className="w-full h-14 rounded-2xl bg-yellow-500 text-yellow-950 font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.99] transition">
          {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Enviando...</> : <><Send className="w-5 h-5" /> Enviar alerta</>}
        </button>
      </div>
    </div>
  );
}