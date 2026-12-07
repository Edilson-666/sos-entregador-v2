import React, { useRef, useState } from "react";
import { api } from "@/api/client";
import { Image } from "@/components/ui/image";
import { X, Loader2, ImagePlus, MapPin, Link2, FileText, Users, Calendar, Eye } from "lucide-react";
import StatePicker, { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";
import SheetSelect from "@/components/SheetSelect";
import { formatDateOnlyBR } from "@/lib/timezone";

const DARK = "";
const inp = `w-full h-11 rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:border-red-500 ${DARK}`;
const areaLabel = "w-full text-left text-xs font-medium text-muted-foreground mb-1.5";

function Section({ n, icon: Icon, title, children }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 pt-1">
        <span className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">{n}</span>
        <span className="text-sm font-semibold flex items-center gap-1.5"><Icon className="w-4 h-4" /> {title}</span>
      </div>
      {children}
    </div>
  );
}

export default function BenefitForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    description: initial?.description || "",
    company_name: initial?.company_name || "",
    image_url: initial?.image_url || "",
    link_url: initial?.link_url || "",
    whatsapp_link: initial?.whatsapp_link || "",
    address: initial?.address || "",
    city: initial?.city || "",
    state: initial?.state || "",
    map_link: initial?.map_link || "",
    extra_info: initial?.extra_info || "",
    area_mode: initial?.area_mode || "brasil",
    target_states: initial?.target_states || [],
    target_cities: initial?.target_cities || [],
    start_date: initial?.start_date || "",
    end_date: initial?.end_date || "",
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [cityState, setCityState] = useState("");
  const [ibgeCities, setIbgeCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [err, setErr] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErr("Formato inválido. Selecione uma imagem (JPG, PNG, WEBP, etc).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr("Imagem muito grande (máx 5MB).");
      return;
    }
    setErr("");
    setUploading(true);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      set("image_url", file_url);
    } catch {
      setErr("Falha no upload da imagem.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const loadCities = async (uf) => {
    setCityState(uf);
    if (!uf) { setIbgeCities([]); return; }
    setLoadingCities(true);
    setIbgeCities([]);
    try {
      const res = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`);
      const json = await res.json();
      setIbgeCities(json.map((c) => c.nome).sort());
    } catch {
      setIbgeCities([]);
    } finally {
      setLoadingCities(false);
    }
  };

  const toggleCity = (cityName) => {
    const key = `${cityState}|${cityName}`;
    setForm((f) => {
      const has = f.target_cities.includes(key);
      return { ...f, target_cities: has ? f.target_cities.filter((c) => c !== key) : [...f.target_cities, key] };
    });
  };
  const removeCity = (key) => setForm((f) => ({ ...f, target_cities: f.target_cities.filter((c) => c !== key) }));

  const validate = () => {
    if (!form.title.trim()) { setErr("Informe o título do benefício."); return false; }
    if (!form.area_mode) { setErr("Selecione o público."); return false; }
    if (!form.start_date || !form.end_date) { setErr("Informe a data de início e término."); return false; }
    if (form.area_mode === "estados" && !form.target_states.length) { setErr("Selecione ao menos um estado."); return false; }
    if (form.area_mode === "municipios" && !form.target_cities.length) { setErr("Selecione ao menos um município."); return false; }
    if (new Date(form.end_date) < new Date(form.start_date)) { setErr("Data de término anterior à data de início."); return false; }
    return true;
  };

  const openPreview = () => { setErr(""); if (validate()) setShowPreview(true); };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    setErr("");
    try {
      await api.functions.invoke("benefitPublish", { ...form, id: initial?.id || null });
      onSaved();
    } catch {
      setErr("Falha ao salvar o anúncio.");
    } finally {
      setSaving(false);
    }
  };

  const scopeLabel = form.area_mode === "brasil"
    ? "Brasil inteiro"
    : form.area_mode === "estados"
      ? (form.target_states.length ? form.target_states.map(estadoNome).join(", ") : "Nenhum estado selecionado")
      : (form.target_cities.length ? form.target_cities.map((c) => c.split("|")[1]).join(", ") : "Nenhum município selecionado");

  const locLabel = [form.address, form.city, form.state ? estadoNome(form.state) : ""].filter(Boolean).join(", ");

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center">
      <div className="bg-card w-full max-w-lg h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:rounded-3xl border border-border flex flex-col overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 bg-card/95 backdrop-blur px-4 py-3.5 border-b border-border flex justify-between items-center z-20 flex-shrink-0">
          <h3 className="font-bold flex items-center gap-2"><span className="text-base">🎁</span> {initial ? "Editar benefício" : "Criar benefício"}</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* 1 — Imagem */}
          <Section n={1} icon={ImagePlus} title="Imagem">
            {form.image_url ? (
              <div className="relative rounded-xl overflow-hidden">
                <div className="aspect-video w-full bg-muted">
                  <Image src={form.image_url} fittingType="fill" className="w-full h-full" />
                </div>
                <button onClick={() => set("image_url", "")} className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full"><X className="w-4 h-4 text-white" /></button>
                <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-2 right-2 px-3 py-1.5 bg-black/60 rounded-full text-xs text-white flex items-center gap-1"><ImagePlus className="w-3.5 h-3.5" /> Trocar foto</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-xl hover:bg-muted active:scale-[0.99] transition">
                {uploading ? <Loader2 className="w-7 h-7 animate-spin text-muted-foreground" /> : <ImagePlus className="w-8 h-8 text-red-500" />}
                <span className="text-sm font-medium mt-2">+ Adicionar foto</span>
                <span className="text-xs text-muted-foreground mt-0.5">Toque para tirar foto ou escolher da galeria</span>
                <span className="text-xs text-muted-foreground mt-0.5">Opcional · JPG, PNG, WEBP (máx 5MB)</span>
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className={`hidden ${DARK}`} onChange={handleImage} />
          </Section>

          {/* 2 — Informações */}
          <Section n={2} icon={FileText} title="Informações">
            <div>
              <label className={areaLabel}>Título do benefício *</label>
              <input className={inp} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Digite o título" />
            </div>
            <div>
              <label className={areaLabel}>Empresa</label>
              <input className={inp} value={form.company_name} onChange={(e) => set("company_name", e.target.value)} placeholder="Nome da empresa" />
            </div>
            <div>
              <label className={areaLabel}>Descrição</label>
              <textarea className={`${inp} h-auto py-2.5 resize-none`} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Descrição da oferta" />
            </div>
            <div>
              <label className={areaLabel}>Informações adicionais</label>
              <textarea className={`${inp} h-auto py-2.5 resize-none`} rows={2} value={form.extra_info} onChange={(e) => set("extra_info", e.target.value)} placeholder="Informações adicionais" />
            </div>
          </Section>

          {/* 3 — Links */}
          <Section n={3} icon={Link2} title="Links">
            <div>
              <label className={areaLabel}>Site</label>
              <input className={inp} value={form.link_url} onChange={(e) => set("link_url", e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className={areaLabel}>WhatsApp</label>
              <input className={inp} value={form.whatsapp_link} onChange={(e) => set("whatsapp_link", e.target.value)} placeholder="https://wa.me/... (opcional)" />
            </div>
          </Section>

          {/* 4 — Localização */}
          <Section n={4} icon={MapPin} title="Localização">
            <div>
              <label className={areaLabel}>Endereço</label>
              <input className={inp} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Endereço (opcional)" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={areaLabel}>Cidade</label>
                <input className={inp} value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Cidade (opcional)" />
              </div>
              <div>
                <label className={areaLabel}>Estado</label>
                <SheetSelect
                  value={form.state}
                  onChange={(v) => set("state", v)}
                  options={[{ value: "", label: "Selecionar" }, ...ESTADOS_LIST.map(([uf, n]) => ({ value: uf, label: n }))]}
                  buttonClassName="h-11 rounded-xl"
                  title="Estado"
                />
              </div>
            </div>
            <div>
              <label className={areaLabel}>Link do mapa</label>
              <input className={inp} value={form.map_link} onChange={(e) => set("map_link", e.target.value)} placeholder="Link do mapa (opcional)" />
            </div>
          </Section>

          {/* 5 — Público */}
          <Section n={5} icon={Users} title="Público">
            <p className="text-xs text-muted-foreground -mt-1">Quem poderá receber este benefício?</p>
            <div className="grid grid-cols-3 gap-2">
              {[["brasil", "Brasil inteiro"], ["estados", "Estados"], ["municipios", "Municípios"]].map(([v, l]) => (
                <button key={v} type="button" onClick={() => set("area_mode", v)} className={`h-11 rounded-xl text-xs font-medium border ${form.area_mode === v ? "border-red-600 bg-red-600/15 text-red-400" : "border-border"}`}>{l}</button>
              ))}
            </div>

            {form.area_mode === "estados" && (
              <button type="button" onClick={() => setShowStatePicker(true)} className="w-full h-11 rounded-xl border border-border text-sm flex items-center justify-between px-3 hover:bg-muted">
                <span className="truncate text-left">{form.target_states.length ? form.target_states.map(estadoNome).join(", ") : "Selecionar estados"}</span>
                {form.target_states.length > 0 && <span className="text-xs text-red-400 flex-shrink-0 ml-2">{form.target_states.length} sel.</span>}
              </button>
            )}

            {form.area_mode === "municipios" && (
              <div className="space-y-3">
                <SheetSelect
                  value={cityState}
                  onChange={(v) => loadCities(v)}
                  options={[{ value: "", label: "Selecione um estado para listar municípios" }, ...ESTADOS_LIST.map(([uf, n]) => ({ value: uf, label: n }))]}
                  buttonClassName="h-11 rounded-xl"
                  title="Estado"
                />
                {loadingCities && <div className="flex justify-center py-2"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>}
                {ibgeCities.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-border p-2 space-y-0.5">
                    {ibgeCities.map((c) => {
                      const key = `${cityState}|${c}`;
                      const sel = form.target_cities.includes(key);
                      return (
                        <label key={key} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer text-sm ${sel ? "bg-red-600/15 text-red-300" : ""}`}>
                          <input type="checkbox" checked={sel} onChange={() => toggleCity(c)} className="w-4 h-4 accent-red-600" />
                          {c}
                        </label>
                      );
                    })}
                  </div>
                )}
                {form.target_cities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {form.target_cities.map((k) => (
                      <span key={k} className="text-xs px-2 py-1 rounded-full bg-muted flex items-center gap-1">
                        {k.split("|")[1]}
                        <button type="button" onClick={() => removeCity(k)} className="hover:text-red-400"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Section>

          {/* 6 — Período */}
          <Section n={6} icon={Calendar} title="Período">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={areaLabel}>Início *</label>
                <input type="date" className={inp} value={form.start_date} onChange={(e) => set("start_date", e.target.value)} />
              </div>
              <div>
                <label className={areaLabel}>Término *</label>
                <input type="date" className={inp} value={form.end_date} onChange={(e) => set("end_date", e.target.value)} />
              </div>
            </div>
          </Section>

          {err && <p className="text-xs text-red-400">{err}</p>}
        </div>

        {/* Footer fixo */}
        <div className="sticky bottom-0 bg-card/95 backdrop-blur px-4 py-3 border-t border-border flex-shrink-0">
          <button onClick={openPreview} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
            <Eye className="w-5 h-5" /> Ver prévia e publicar
          </button>
        </div>
      </div>

      {/* Prévia */}
      {showPreview && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-end sm:items-center justify-center">
          <div className="bg-card w-full max-w-lg h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:rounded-3xl border border-border flex flex-col overflow-hidden">
            <div className="sticky top-0 bg-card/95 backdrop-blur px-4 py-3.5 border-b border-border flex justify-between items-center flex-shrink-0">
              <h3 className="font-bold flex items-center gap-2"><Eye className="w-4 h-4" /> Prévia do benefício</h3>
              <button onClick={() => setShowPreview(false)} className="p-2 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div className="rounded-2xl border border-border overflow-hidden bg-background">
                {form.image_url ? (
                  <div className="aspect-video w-full bg-muted"><Image src={form.image_url} fittingType="fill" className="w-full h-full" /></div>
                ) : (
                  <div className="aspect-video w-full bg-muted flex items-center justify-center"><ImagePlus className="w-8 h-8 text-muted-foreground" /></div>
                )}
                <div className="p-4 space-y-2">
                  <h2 className="font-bold text-lg">{form.title || "Sem título"}</h2>
                  {form.company_name && <p className="text-xs text-muted-foreground flex items-center gap-1"><FileText className="w-3 h-3" /> {form.company_name}</p>}
                  {form.description && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{form.description}</p>}
                  {locLabel && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> {locLabel}</p>}
                  {form.start_date && form.end_date && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDateOnlyBR(form.start_date)} → {formatDateOnlyBR(form.end_date)}</p>
                  )}
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Users className="w-3 h-3" /> {scopeLabel}</p>
                </div>
              </div>
              {err && <p className="text-xs text-red-400">{err}</p>}
            </div>
            <div className="sticky bottom-0 bg-card/95 backdrop-blur px-4 py-3 border-t border-border flex gap-2 flex-shrink-0">
              <button onClick={() => setShowPreview(false)} className="flex-1 h-11 rounded-xl border border-border text-sm font-medium">Voltar</button>
              <button onClick={save} disabled={saving} className="flex-1 h-11 rounded-xl bg-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />} Publicar benefício
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Seletor de estados */}
      {showStatePicker && (
        <StatePicker
          selected={form.target_states}
          allowAll={false}
          onSave={(states) => set("target_states", states)}
          onClose={() => setShowStatePicker(false)}
          title="Estados do anúncio"
        />
      )}
    </div>
  );
}