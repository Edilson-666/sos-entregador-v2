import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { ALERT_TYPES } from "@/components/AlertCard";
import { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";
import { fetchCep } from "@/lib/cep";
import { Loader2, MapPin, Send, X, Users, Globe, Building2, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";
import SheetSelect from "@/components/SheetSelect";

const RADII = [1, 5, 10, 15, 20, 30];
const AREA_MODES = [
  { id: "raio", label: "Raio", icon: CircleDot, desc: "Localização + raio" },
  { id: "cidade", label: "Cidade", icon: Building2, desc: "Uma cidade inteira" },
  { id: "estado", label: "Estado", icon: MapPin, desc: "Estado inteiro" },
  { id: "brasil", label: "Todo o Brasil", icon: Globe, desc: "Comunicado nacional" },
];

export default function RegionalAlertCreate() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [form, setForm] = useState({
    area_mode: "estado",
    tipo: "comunicado",
    titulo: "",
    descricao: "",
    data_evento: "",
    horario: "",
    local: "",
    estado: "",
    cidade: "",
    cep: "",
    raio_km: 10,
  });
  const [cepInfo, setCepInfo] = useState(null);
  const [estimativa, setEstimativa] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  React.useEffect(() => {
    api.auth.me().then((u) => {
      setMe(u);
      const authorized = u.lider_todos_estados ? ESTADOS_LIST.map((e) => e[0]) : (Array.isArray(u.lider_estados) && u.lider_estados.length ? u.lider_estados : (u.lider_estado ? [u.lider_estado] : []));
      setForm((f) => ({ ...f, estado: authorized[0] || "", area_mode: u.lider_todos_estados ? "estado" : "estado" }));
    });
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const authorizedStates = me ? (me.lider_todos_estados ? ESTADOS_LIST.map((e) => e[0]) : (Array.isArray(me.lider_estados) && me.lider_estados.length ? me.lider_estados : (me.lider_estado ? [me.lider_estado] : []))) : [];
  const canBrasil = !!me?.lider_todos_estados;

  const onCep = async (val) => {
    set("cep", val);
    const info = await fetchCep(val);
    if (info) {
      setCepInfo(info);
      setForm((f) => ({ ...f, cidade: info.cidade || f.cidade, estado: info.estado && authorizedStates.includes(info.estado) ? info.estado : f.estado }));
    }
  };

  const geocode = async () => {
    const q = form.cep ? `${form.cep}, ${form.estado}` : `${form.cidade}, ${form.estado}, Brasil`;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data && data[0]) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    } catch {}
    return null;
  };

  const estimate = async () => {
    setError("");
    if (!form.titulo || !form.tipo) { setError("Preencha tipo e título."); return; }
    if (form.area_mode !== "brasil" && !form.estado) { setError("Selecione o estado."); return; }
    if (form.area_mode === "cidade" && !form.cidade) { setError("Informe a cidade."); return; }
    if (form.area_mode === "raio" && !form.cep) { setError("Informe o CEP para o raio."); return; }
    setEstimating(true);
    try {
      let center = null;
      if (form.area_mode === "raio") center = await geocode();
      const res = await api.functions.invoke("regionalAlertEstimate", {
        area_mode: form.area_mode,
        estado: form.area_mode === "brasil" ? null : form.estado,
        cidade: form.area_mode === "cidade" ? form.cidade : null,
        raio_km: form.raio_km,
        center_lat: center?.lat || null,
        center_lng: center?.lng || null,
      });
      setEstimativa(res.data.estimativa);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setEstimating(false);
    }
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      let center = form.area_mode === "raio" ? await geocode() : null;
      const res = await api.functions.invoke("regionalAlertSend", {
        area_mode: form.area_mode,
        estado: form.area_mode === "brasil" ? null : form.estado,
        cidade: form.area_mode === "cidade" ? form.cidade : null,
        cep: form.area_mode === "raio" ? form.cep : null,
        raio_km: form.raio_km,
        center_lat: center?.lat || null,
        center_lng: center?.lng || null,
        tipo: form.tipo,
        titulo: form.titulo,
        descricao: form.descricao,
        data_evento: form.data_evento,
        horario: form.horario,
        local: form.local,
      });
      navigate("/lider");
    } catch (e) {
      setError(e.response?.data?.error || e.message);
      setConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  const areaLabel = () => {
    if (form.area_mode === "brasil") return "Todo o Brasil";
    if (form.area_mode === "estado") return `${estadoNome(form.estado)} — estado inteiro`;
    if (form.area_mode === "cidade") return `${form.cidade} — ${form.estado}`;
    if (form.area_mode === "raio") return `Raio de ${form.raio_km} km ${form.cep ? `(CEP ${form.cep})` : ""}`;
    return "";
  };
  const tipoLabel = ALERT_TYPES[form.tipo]?.label || form.tipo;

  if (!me) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-500 rounded-full animate-spin" /></div>;

  const inputCls = "w-full h-11 px-3 rounded-xl bg-background border border-input text-foreground text-sm";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate("/lider")} className="p-2 -ml-2 rounded-full hover:bg-muted"><X className="w-5 h-5 text-foreground" /></button>
        <h1 className="text-lg font-bold text-foreground">Novo alerta regional</h1>
      </div>

      {error && <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-sm text-red-300">{error}</div>}

      {/* Área do alerta */}
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-2">Área do alerta</p>
        <div className="grid grid-cols-2 gap-2">
          {AREA_MODES.map((m) => {
            const Icon = m.icon;
            const disabled = m.id === "brasil" && !canBrasil;
            return (
              <button key={m.id} disabled={disabled} onClick={() => set("area_mode", m.id)} className={cn("p-3 rounded-xl border text-left transition disabled:opacity-30", form.area_mode === m.id ? "border-red-500 bg-red-500/15" : "border-border bg-card")}>
                <Icon className="w-4 h-4 text-muted-foreground mb-1" />
                <div className="text-sm font-medium text-foreground">{m.label}</div>
                <div className="text-xs text-muted-foreground">{m.desc}</div>
              </button>
            );
          })}
        </div>
        {form.area_mode === "brasil" && !canBrasil && <p className="text-xs text-yellow-400 mt-1">O comunicado nacional está disponível apenas para líderes com acesso a todos os estados.</p>}
      </div>

      {form.area_mode === "estado" && (
        <div>
          <label className="text-sm font-medium text-muted-foreground">Estado</label>
          <SheetSelect
            value={form.estado}
            onChange={(v) => set("estado", v)}
            options={authorizedStates.map((uf) => ({ value: uf, label: estadoNome(uf) }))}
            buttonClassName="h-11 rounded-xl w-full mt-1"
            title="Estado"
          />
        </div>
      )}

      {form.area_mode === "cidade" && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-muted-foreground">Estado</label>
            <SheetSelect
              value={form.estado}
              onChange={(v) => set("estado", v)}
              options={authorizedStates.map((uf) => ({ value: uf, label: estadoNome(uf) }))}
              buttonClassName="h-11 rounded-xl w-full mt-1"
              title="Estado"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">Cidade</label>
            <input value={form.cidade} onChange={(e) => set("cidade", e.target.value)} className={inputCls + " mt-1"} placeholder="Ex: Joinville" />
          </div>
        </div>
      )}

      {form.area_mode === "raio" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Estado</label>
              <SheetSelect
                value={form.estado}
                onChange={(v) => set("estado", v)}
                options={authorizedStates.map((uf) => ({ value: uf, label: estadoNome(uf) }))}
                buttonClassName="h-11 rounded-xl w-full mt-1"
                title="Estado"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">CEP</label>
              <input value={form.cep} onChange={(e) => onCep(e.target.value)} className={inputCls + " mt-1"} placeholder="00000-000" />
            </div>
          </div>
          {cepInfo && <p className="text-xs text-green-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> {cepInfo.rua}, {cepInfo.bairro} — {cepInfo.cidade}/{cepInfo.estado}</p>}
          <div>
            <label className="text-sm font-medium text-muted-foreground">Raio de envio</label>
            <div className="grid grid-cols-6 gap-2 mt-1">
              {RADII.map((r) => (
                <button key={r} onClick={() => set("raio_km", r)} className={cn("h-10 rounded-xl border text-sm", form.raio_km === r ? "border-red-500 bg-red-500/15 text-foreground" : "border-border bg-card text-muted-foreground")}>{r}km</button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div>
        <p className="text-sm font-medium text-muted-foreground mb-2">Tipo de alerta</p>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(ALERT_TYPES).map(([id, t]) => (
            <button key={id} onClick={() => set("tipo", id)} className={cn("p-3 rounded-xl border text-center transition", form.tipo === id ? "border-red-500 bg-red-500/15" : "border-border bg-card")}>
              <div className="text-xl">{t.emoji}</div>
              <div className="text-xs text-muted-foreground mt-1">{t.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-muted-foreground">Título *</label>
          <input value={form.titulo} onChange={(e) => set("titulo", e.target.value)} className={inputCls + " mt-1"} placeholder="Ex: Encontro de entregadores" />
        </div>
        <div>
          <label className="text-sm font-medium text-muted-foreground">Descrição</label>
          <textarea value={form.descricao} onChange={(e) => set("descricao", e.target.value)} rows={4} className="w-full mt-1 p-3 rounded-xl bg-background border border-input text-foreground text-sm" placeholder="Detalhes do alerta..." />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-muted-foreground">Data</label>
            <input type="date" value={form.data_evento} onChange={(e) => set("data_evento", e.target.value)} className={inputCls + " mt-1"} />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">Horário</label>
            <input type="time" value={form.horario} onChange={(e) => set("horario", e.target.value)} className={inputCls + " mt-1"} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-muted-foreground">Local do evento (opcional)</label>
          <input value={form.local} onChange={(e) => set("local", e.target.value)} className={inputCls + " mt-1"} placeholder="Ex: Praça central" />
        </div>
      </div>

      <button onClick={estimate} disabled={estimating} className="w-full h-12 rounded-2xl border border-border bg-card text-foreground font-medium flex items-center justify-center gap-2 disabled:opacity-40">
        {estimating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />} Estimar destinatários
      </button>

      {estimativa != null && (
        <div className="rounded-2xl bg-blue-500/10 border border-blue-500/30 p-4 text-center">
          <p className="text-sm text-blue-600 dark:text-blue-300">Este alerta será enviado aproximadamente para</p>
          <p className="text-3xl font-black text-foreground my-1">{estimativa}</p>
          <p className="text-sm text-blue-600 dark:text-blue-300">entregadores da região selecionada.</p>
          <button onClick={() => setConfirmOpen(true)} className="w-full h-12 mt-3 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-red-700">
            <Send className="w-4 h-4" /> Confirmar envio
          </button>
        </div>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-card rounded-3xl p-6 max-w-sm w-full border border-border">
            <Send className="w-10 h-10 mx-auto text-red-500 mb-3" />
            <p className="text-lg font-semibold text-center mb-4">Confirmar envio do alerta?</p>
            <div className="rounded-2xl bg-muted/50 p-4 space-y-2 text-sm mb-5">
              <div className="flex justify-between"><span className="text-muted-foreground">Tipo</span><span className="font-medium">{tipoLabel}</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground flex-shrink-0">Área</span><span className="font-medium text-right">{areaLabel()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Público estimado</span><span className="font-bold text-red-400">~{estimativa} usuários</span></div>
            </div>
            <p className="text-xs text-muted-foreground text-center mb-5">Este alerta será enviado para aproximadamente {estimativa} usuários elegíveis.</p>
            <div className="space-y-2">
              <button onClick={send} disabled={sending} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-40">
                {sending && <Loader2 className="w-4 h-4 animate-spin" />} Confirmar envio
              </button>
              <button onClick={() => setConfirmOpen(false)} className="w-full h-12 rounded-2xl border border-border font-medium">Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}