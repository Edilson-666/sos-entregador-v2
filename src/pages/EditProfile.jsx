import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import { fetchCep } from "@/lib/cep";
import UserAvatar from "@/components/UserAvatar";
import { Loader2, Camera, Trash2, ArrowLeft, Save } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import SheetSelect from "@/components/SheetSelect";

const ESTADOS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
const PLATFORMS = ["iFood", "Uber", "Rappi", "99", "Loggi", "Outra"];

export default function EditProfile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api.auth.me().then((me) => {
      setUser(me);
      setForm({
        nome_preferido: me.nome_preferido || "",
        telefone: me.telefone || "",
        cep: me.cep || "",
        rua: me.rua || "",
        numero: me.numero || "",
        complemento: me.complemento || "",
        bairro: me.bairro || "",
        cidade: me.cidade || "",
        estado: me.estado || "",
        plataforma: me.plataforma || "iFood",
        foto: me.foto || "",
      });
    });
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onCep = async (val) => {
    set("cep", val);
    const clean = (val || "").replace(/\D/g, "");
    if (clean.length !== 8) return;
    setCepLoading(true);
    const info = await fetchCep(val);
    setCepLoading(false);
    if (info) {
      setForm((f) => ({ ...f, rua: info.rua || f.rua, bairro: info.bairro || f.bairro, cidade: info.cidade || f.cidade, estado: info.estado || f.estado }));
    }
  };

  const onPhoto = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Formato inválido", description: "Selecione uma imagem." }); return; }
    if (file.size > 5 * 1024 * 1024) { toast({ title: "Imagem muito grande", description: "Máximo de 5 MB." }); return; }
    setUploading(true);
    try {
      const { file_url } = await api.integrations.Core.UploadFile({ file });
      set("foto", file_url);
    } catch (e) {
      toast({ title: "Erro no upload", description: e.message });
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.auth.updateMe(form);
      toast({ title: "Perfil atualizado" });
      navigate("/perfil");
    } catch (e) {
      toast({ title: "Erro ao salvar", description: e.message });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;

  const inputCls = "w-full h-11 px-3 rounded-xl bg-background border border-input text-sm";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate("/perfil")} className="p-2 -ml-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-bold">Editar perfil</h1>
      </div>

      <div className="rounded-2xl border border-border p-5 flex flex-col items-center">
        <UserAvatar user={{ ...user, foto: form.foto }} size="lg" showBadge={false} />
        <div className="flex gap-2 mt-4">
          <button onClick={() => fileRef.current?.click()} className="text-sm px-4 h-10 rounded-xl bg-red-600 text-white font-medium flex items-center gap-2">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />} {form.foto ? "Trocar foto" : "Adicionar foto"}
          </button>
          {form.foto && (
            <button onClick={() => set("foto", "")} className="text-sm px-4 h-10 rounded-xl border border-border flex items-center gap-2 text-red-400">
              <Trash2 className="w-4 h-4" /> Remover
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files[0])} />
        <p className="text-xs text-muted-foreground mt-2">JPG ou PNG, até 5 MB.</p>
      </div>

      <div className="rounded-2xl border border-border p-4 space-y-3">
        <div>
          <label className="text-sm font-medium">Nome completo</label>
          <input value={user.nome_completo || user.full_name || ""} disabled className={inputCls + " mt-1 opacity-60"} />
          <p className="text-xs text-muted-foreground mt-1">O nome completo é definido no cadastro. Para alterar, contate o suporte.</p>
        </div>
        <div>
          <label className="text-sm font-medium">Como prefere ser chamado</label>
          <input value={form.nome_preferido} onChange={(e) => set("nome_preferido", e.target.value)} className={inputCls + " mt-1"} placeholder="Apelido" />
        </div>
        <div>
          <label className="text-sm font-medium">Telefone</label>
          <input value={form.telefone} onChange={(e) => set("telefone", e.target.value)} className={inputCls + " mt-1"} placeholder="(00) 00000-0000" />
        </div>
        <div>
          <label className="text-sm font-medium">CEP</label>
          <div className="relative mt-1">
            <input value={form.cep} onChange={(e) => onCep(e.target.value)} className={inputCls} placeholder="00000-000" />
            {cepLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Rua</label>
          <input value={form.rua} onChange={(e) => set("rua", e.target.value)} className={inputCls + " mt-1"} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Número</label>
            <input value={form.numero} onChange={(e) => set("numero", e.target.value)} className={inputCls + " mt-1"} />
          </div>
          <div>
            <label className="text-sm font-medium">Complemento</label>
            <input value={form.complemento} onChange={(e) => set("complemento", e.target.value)} className={inputCls + " mt-1"} />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Bairro</label>
          <input value={form.bairro} onChange={(e) => set("bairro", e.target.value)} className={inputCls + " mt-1"} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-sm font-medium">Cidade</label>
            <input value={form.cidade} onChange={(e) => set("cidade", e.target.value)} className={inputCls + " mt-1"} />
          </div>
          <div>
            <label className="text-sm font-medium">Estado</label>
            <SheetSelect
              value={form.estado}
              onChange={(v) => set("estado", v)}
              options={[{ value: "", label: "--" }, ...ESTADOS.map((uf) => ({ value: uf, label: uf }))]}
              buttonClassName="h-11 rounded-xl mt-1"
              title="Estado"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Plataforma de entrega</label>
          <SheetSelect
            value={form.plataforma}
            onChange={(v) => set("plataforma", v)}
            options={PLATFORMS}
            buttonClassName="h-11 rounded-xl mt-1"
            title="Plataforma de entrega"
          />
        </div>
      </div>

      <button onClick={save} disabled={saving} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-40">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Salvar alterações
      </button>
    </div>
  );
}