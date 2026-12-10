import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import SheetSelect from "@/components/SheetSelect";
import { ESTADOS_LIST } from "@/components/StatePicker";
import PrivateImage from "@/components/PrivateImage";
import { toast } from "@/components/ui/use-toast";
import {
  Loader2, Upload, CheckCircle, XCircle, AlertTriangle, ShieldCheck,
  Camera, FileText, UserCircle, ChevronRight, ChevronLeft, Clock, RefreshCw,
} from "lucide-react";
import { fetchCep } from "@/lib/cep";
import { compressImage } from "@/lib/imageCompress";
import { formatDateBR, formatDateTimeBR } from "@/lib/timezone";
import InviteCard from "@/components/InviteCard";

const STEPS = [
  { id: 1, label: "Dados", icon: UserCircle },
  { id: 2, label: "Documento", icon: FileText },
  { id: 3, label: "Foto", icon: Camera },
  { id: 4, label: "Termos", icon: ShieldCheck },
];

const DOC_OPTIONS = [
  { value: "cnh", label: "CNH (Carteira Nacional de Habilitação)" },
  { value: "outro", label: "Outro documento de identificação" },
];

const initialForm = (u = {}) => ({
  nome_verificacao: u.nome_completo || u.full_name || "",
  cep: u.cep || "",
  estado: u.estado || "",
  cidade: u.cidade || "",
  bairro: u.bairro || "",
  rua: u.rua || "",
  numero: u.numero || "",
  complemento: u.complemento || "",
  telefone: u.telefone || "",
  email: u.email || "",
  documento_type: "cnh",
  foto_frente: "",
  foto_verso: "",
  foto_usuario: "",
  dados_conferidos: false,
  termos_aceitos: false,
});

export default function Verification() {
  const [user, setUser] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm());
  const [uploading, setUploading] = useState(null);
  const [cepLoading, setCepLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const me = await api.auth.me();
      setUser(me);
      setForm(initialForm(me));
      const list = await api.entities.IdentityVerification.filter({ user_id: me.id }, "-created_date", 50);
      setVerifications(list);
    } catch (e) {
      toast({ title: "Erro ao carregar verificação", description: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const current = verifications[0];

  const onCep = async (val) => {
    setForm((f) => ({ ...f, cep: val }));
    const clean = (val || "").replace(/\D/g, "");
    if (clean.length !== 8) return;
    setCepLoading(true);
    const info = await fetchCep(val);
    setCepLoading(false);
    if (info) {
      setForm((f) => ({
        ...f,
        rua: info.rua || f.rua,
        bairro: info.bairro || f.bairro,
        cidade: info.cidade || f.cidade,
        estado: info.estado || f.estado,
      }));
    }
  };

  const handleUpload = async (field, file, input) => {
    if (input) input.value = "";
    if (!file) return;
    setUploading(field);
    try {
      const img = await compressImage(file);
      if (img.size > 10 * 1024 * 1024) {
        toast({ title: "Arquivo muito grande", description: "Máximo 10 MB." });
        return;
      }
      // Documentos vão para a pasta privada (só você e o admin veem).
      const { file_path } = await api.integrations.Core.UploadPrivateFile({ file: img });
      setForm((f) => ({ ...f, [field]: file_path }));
      toast({ title: "Imagem enviada com sucesso ✅" });
    } catch (e) {
      toast({ title: "Erro no upload da imagem", description: e?.message || "Verifique sua conexão e tente novamente." });
    } finally {
      setUploading(null);
    }
  };

  const submit = async () => {
    if (!form.dados_conferidos) { toast({ title: "Confirme seus dados pessoais antes de continuar." }); return; }
    if (!form.termos_aceitos) { toast({ title: "Você deve concordar com os termos para enviar." }); return; }
    setSubmitting(true);
    try {
      const payload = {
        nome_verificacao: form.nome_verificacao,
        cep: form.cep,
        estado: form.estado,
        cidade: form.cidade,
        bairro: form.bairro,
        rua: form.rua,
        numero: form.numero,
        complemento: form.complemento,
        telefone: form.telefone,
        email: form.email,
        documento_type: form.documento_type,
        foto_frente: form.foto_frente,
        foto_verso: form.foto_verso,
        foto_usuario: form.foto_usuario,
        termos_aceitos: form.termos_aceitos,
      };
      await api.functions.invoke("verificationSubmit", payload);
      await load();
      setStep(1);
      toast({ title: "Verificação enviada para análise ✅" });
    } catch (e) {
      const msg = e?.response?.data?.error || e?.message || "Erro ao enviar verificação.";
      toast({ title: "Não foi possível enviar", description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const refazer = () => {
    setForm(initialForm(user));
    setStep(1);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;
  }

  if (current?.status === "em_analise") {
    return (
      <div className="space-y-4">
        <StatusCard icon={<Clock className="w-10 h-10 text-blue-400" />} title="⏳ Verificação em análise" color="blue">
          Recebemos seus dados e documentos.<br />
          Nossa equipe irá analisar as informações enviadas.<br />
          Quando a análise for concluída, você receberá uma notificação informando se a sua verificação foi aprovada ou não.
        </StatusCard>
        <InviteCard />
        <div className="rounded-2xl border border-border bg-card p-4 text-sm">
          <p className="text-xs text-muted-foreground mb-2">Solicitação enviada em</p>
          <p className="font-medium">{formatDateTimeBR(current.created_date)}</p>
        </div>
        <Link to="/" className="block text-center text-sm text-muted-foreground underline">Voltar ao início</Link>
      </div>
    );
  }

  if (current?.status === "verificado") {
    return (
      <div className="space-y-4">
        <StatusCard icon={<CheckCircle className="w-10 h-10 text-green-400" />} title="✅ Verificação aprovada" color="green">
          Sua identidade foi verificada com sucesso. Agora você pode utilizar as funcionalidades liberadas da plataforma.
        </StatusCard>
        <Link to="/" className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center">Ir para o início</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-blue-500/10 border border-blue-500/30 p-4 text-sm">
        <p className="font-medium mb-1 text-blue-300 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Verificação de identidade</p>
        <p className="text-blue-200/80">Para usar o SOS Entregador, você precisa concluir sua verificação. Siga os passos abaixo.</p>
      </div>

      {current?.status === "reprovado" && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300">
          <p className="font-medium mb-1 flex items-center gap-1"><XCircle className="w-4 h-4" /> Verificação não aprovada</p>
          <p className="text-red-200/90">{current.motivo_reprovacao || "Sua verificação não foi aprovada."}</p>
          <p className="text-xs text-red-200/70 mt-2">Você pode corrigir os dados e enviar novamente. Suas tentativas anteriores são mantidas no histórico.</p>
        </div>
      )}

      <div className="flex items-center justify-between">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <React.Fragment key={s.id}>
              <div className="flex flex-col items-center gap-1">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 ${active ? "border-red-600 bg-red-600 text-white" : done ? "border-green-500 bg-green-500/15 text-green-400" : "border-border text-muted-foreground"}`}>
                  {done ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <span className={`text-xs ${active ? "text-red-500 font-medium" : "text-muted-foreground"}`}>{s.label}</span>
              </div>
              {s.id < STEPS.length && <div className={`flex-1 h-0.5 mx-1 -mt-4 ${step > s.id ? "bg-green-500" : "bg-border"}`} />}
            </React.Fragment>
          );
        })}
      </div>

      {step === 1 && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <p className="font-medium text-sm flex items-center gap-1.5"><UserCircle className="w-4 h-4 text-red-500" /> Dados pessoais</p>
          <Field label="Nome completo *">
            <input value={form.nome_verificacao} onChange={(e) => setForm((f) => ({ ...f, nome_verificacao: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" />
            {(user.nome_completo || user.full_name) && (user.nome_completo || user.full_name).trim().toLowerCase() !== (form.nome_verificacao || "").trim().toLowerCase() && form.nome_verificacao && (
              <p className="text-xs text-yellow-500 mt-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> O nome difere do cadastro — será sinalizado para análise.</p>
            )}
          </Field>
          <Field label="CEP *">
            <div className="relative">
              <input value={form.cep} onChange={(e) => onCep(e.target.value)} placeholder="00000-000" className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" />
              {cepLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
            </div>
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2"><Field label="Cidade"><input value={form.cidade} onChange={(e) => setForm((f) => ({ ...f, cidade: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field></div>
            <Field label="Estado"><SheetSelect value={form.estado} onChange={(v) => setForm((f) => ({ ...f, estado: v }))} options={[{ value: "", label: "--" }, ...ESTADOS_LIST.map(([uf, n]) => ({ value: uf, label: n }))]} buttonClassName="h-11 rounded-xl w-full" title="Estado" /></Field>
          </div>
          <Field label="Bairro"><input value={form.bairro} onChange={(e) => setForm((f) => ({ ...f, bairro: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
          <Field label="Rua / Logradouro"><input value={form.rua} onChange={(e) => setForm((f) => ({ ...f, rua: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Número"><input value={form.numero} onChange={(e) => setForm((f) => ({ ...f, numero: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
            <Field label="Complemento"><input value={form.complemento} onChange={(e) => setForm((f) => ({ ...f, complemento: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
          </div>
          <Field label="Telefone"><input value={form.telefone} onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))} placeholder="(00) 00000-0000" className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
          <Field label="E-mail"><input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="w-full h-11 px-3 rounded-xl bg-background border border-input text-sm" /></Field>
          <label className="flex items-start gap-2 text-sm pt-1">
            <input type="checkbox" checked={form.dados_conferidos} onChange={(e) => setForm((f) => ({ ...f, dados_conferidos: e.target.checked }))} className="w-4 h-4 mt-0.5 accent-red-600" />
            <span>Confirmei que os dados pessoais e o endereço acima estão corretos.</span>
          </label>
          <button onClick={() => setStep(2)} disabled={!form.nome_verificacao || !form.cep || !form.dados_conferidos} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-1 disabled:opacity-40">Próximo <ChevronRight className="w-4 h-4" /></button>
        </div>
      )}

      {step === 2 && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <p className="font-medium text-sm flex items-center gap-1.5"><FileText className="w-4 h-4 text-red-500" /> Documento de identificação</p>
          <Field label="Tipo de documento *"><SheetSelect value={form.documento_type} onChange={(v) => setForm((f) => ({ ...f, documento_type: v }))} options={DOC_OPTIONS} buttonClassName="h-11 rounded-xl w-full" title="Tipo de documento" /></Field>
          <PhotoUpload field="foto_frente" label="Foto da frente" form={form} uploading={uploading} onUpload={handleUpload} />
          <PhotoUpload field="foto_verso" label="Foto do verso" form={form} uploading={uploading} onUpload={handleUpload} />
          <div className="flex gap-2 pt-1">
            <button onClick={() => setStep(1)} className="flex-1 h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-1"><ChevronLeft className="w-4 h-4" /> Voltar</button>
            <button onClick={() => setStep(3)} disabled={!form.foto_frente || !form.foto_verso} className="flex-1 h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-1 disabled:opacity-40">Próximo <ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <p className="font-medium text-sm flex items-center gap-1.5"><Camera className="w-4 h-4 text-red-500" /> Foto do rosto</p>
          <div className="rounded-xl bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-blue-200/90 space-y-1">
            <p>• Mantenha o rosto visível e centralizado.</p>
            <p>• Use um local com boa iluminação.</p>
            <p>• Não utilize foto de outra pessoa.</p>
            <p>• Não utilize imagem editada ou com filtros.</p>
          </div>
          <PhotoUpload field="foto_usuario" label="Sua foto" form={form} uploading={uploading} onUpload={handleUpload} capture="user" />
          <div className="flex gap-2 pt-1">
            <button onClick={() => setStep(2)} className="flex-1 h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-1"><ChevronLeft className="w-4 h-4" /> Voltar</button>
            <button onClick={() => setStep(4)} disabled={!form.foto_usuario} className="flex-1 h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-1 disabled:opacity-40">Próximo <ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <p className="font-medium text-sm flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-red-500" /> Termos da plataforma</p>
          <p className="text-sm text-muted-foreground">Antes de enviar, leia e concorde com os termos da plataforma.</p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={form.termos_aceitos} onChange={(e) => setForm((f) => ({ ...f, termos_aceitos: e.target.checked }))} className="w-4 h-4 mt-0.5 accent-red-600" />
            <span>Li e concordo com os <Link to="/termos" className="text-red-500 underline">Termos de Uso</Link> e com a <Link to="/privacidade" className="text-red-500 underline">Política de Privacidade</Link> da plataforma.</span>
          </label>
          <div className="flex gap-2 pt-1">
            <button onClick={() => setStep(3)} className="flex-1 h-12 rounded-2xl border border-border font-medium flex items-center justify-center gap-1"><ChevronLeft className="w-4 h-4" /> Voltar</button>
            <button onClick={submit} disabled={!form.termos_aceitos || submitting} className="flex-1 h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-40">{submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</> : "Enviar para análise"}</button>
          </div>
        </div>
      )}

      {verifications.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <p className="text-xs font-medium text-muted-foreground">HISTÓRICO DE VERIFICAÇÕES</p>
          {verifications.map((v) => (
            <div key={v.id} className="flex items-center justify-between text-sm py-1 border-b border-border last:border-0">
              <span className="text-muted-foreground">{formatDateBR(v.created_date)}</span>
              <StatusBadge status={v.status} />
            </div>
          ))}
        </div>
      )}

      {current?.status === "reprovado" && (
        <button onClick={refazer} className="w-full h-11 rounded-2xl border border-red-500/40 text-red-400 text-sm font-medium flex items-center justify-center gap-2 hover:bg-red-500/10"><RefreshCw className="w-4 h-4" /> Enviar nova verificação</button>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return <div><label className="text-sm font-medium">{label}</label><div className="mt-1">{children}</div></div>;
}

function PhotoUpload({ field, label, form, uploading, onUpload, capture }) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const hasImage = !!form[field];

  const openCamera = (e) => {
    e.preventDefault();
    e.stopPropagation();
    cameraInputRef.current?.click();
  };

  const openGallery = (e) => {
    e.preventDefault();
    e.stopPropagation();
    galleryInputRef.current?.click();
  };

  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      {hasImage ? (
        <div className="mt-2 space-y-2">
          <div className="rounded-xl overflow-hidden border border-border bg-muted/30 h-44">
            <PrivateImage src={form[field]} alt={label} fittingType="fit" className="w-full h-full" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => document.getElementById(`camera-${field}`)?.click()} className="flex-1 h-9 rounded-xl border border-border text-xs font-medium flex items-center justify-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" /> Tirar nova foto
            </button>
            <a href={form[field]} target="_blank" rel="noreferrer" className="flex-1 h-9 rounded-xl border border-border text-xs font-medium flex items-center justify-center">Ver imagem</a>
          </div>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={openCamera} disabled={uploading === field} className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-border cursor-pointer hover:bg-muted disabled:opacity-50">
            {uploading === field ? <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /> : <><Camera className="w-6 h-6 text-muted-foreground mb-1" /><span className="text-xs text-muted-foreground">Tirar foto</span></>}
          </button>
          <button type="button" onClick={openGallery} disabled={uploading === field} className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-border cursor-pointer hover:bg-muted disabled:opacity-50">
            {uploading === field ? <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /> : <><Upload className="w-6 h-6 text-muted-foreground mb-1" /><span className="text-xs text-muted-foreground">Escolher da galeria</span></>}
          </button>
        </div>
      )}
      <input id={`camera-${field}`} ref={cameraInputRef} type="file" accept="image/*" capture={capture === "user" ? "user" : "environment"} className="sr-only" onChange={(e) => onUpload(field, e.target.files?.[0], e.target)} />
      <input ref={galleryInputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => onUpload(field, e.target.files?.[0], e.target)} />
    </div>
  );
}

function StatusCard({ icon, title, color, children }) {
  const ring = color === "green" ? "border-green-500/30 bg-green-500/10" : color === "blue" ? "border-blue-500/30 bg-blue-500/10" : "border-border bg-card";
  return (
    <div className={`rounded-2xl border ${ring} p-6 text-center`}>
      <div className="w-16 h-16 mx-auto rounded-full bg-background/50 flex items-center justify-center mb-3">{icon}</div>
      <p className="text-lg font-bold mb-2">{title}</p>
      <p className="text-sm text-muted-foreground leading-relaxed">{children}</p>
    </div>
  );
}
