import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import UserAvatar from "@/components/UserAvatar";
import { ArrowLeft, ShieldCheck, CheckCircle, XCircle, RefreshCw, MapPin, Home, Siren, Star, Flag, Activity, AlertTriangle } from "lucide-react";
import { estadoNome } from "@/components/StatePicker";
import PrivateImage, { usePrivateUrl } from "@/components/PrivateImage";
import { formatDateBR, formatDateTimeBR } from "@/lib/timezone";
import DeleteUserDialog from "@/components/admin/DeleteUserDialog";

const TABS = [
  { id: "conta", label: "Conta", icon: Activity },
  { id: "endereco", label: "Endereço", icon: Home },
  { id: "verificacao", label: "Verificação", icon: ShieldCheck },
  { id: "sos", label: "SOS", icon: Siren },
  { id: "avaliacoes", label: "Avaliações", icon: Star },
  { id: "denuncias", label: "Denúncias", icon: Flag },
  { id: "atividade", label: "Atividade", icon: Activity },
];

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("conta");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [me, setMe] = useState(null);
  const [isMainAdmin, setIsMainAdmin] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.functions.invoke("adminGetUserDetail", { user_id: id });
      setData(res.data);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.auth.me().then(setMe);
    load();
  }, [id]);

  // Botão de excluir conta apenas para o Administrador Principal
  // (e-mail configurado em AppSetting). O backend revalida a permissão.
  useEffect(() => {
    if (!me || me.role !== "admin") return;
    api.entities.AppSetting.list("-created_date", 200).then((s) => {
      const email = (s.find((x) => x.chave === "admin_email")?.valor || "").trim().toLowerCase();
      setIsMainAdmin(!email || (me.email || "").trim().toLowerCase() === email);
    }).catch(() => {});
  }, [me]);

  const log = async (action) => {
    await api.entities.AdminLog.create({ admin_id: me?.id, admin_name: me?.full_name, action, target_type: "User", target_id: id });
  };

  const reviewVerification = async (v, action) => {
    let motivo = "";
    if (action === "reprovar") {
      motivo = prompt("Motivo da reprovação:") || "";
      if (!motivo.trim()) return;
    } else if (action === "nova") {
      motivo = prompt("Instrução para nova verificação (opcional):") || "";
    }
    try {
      await api.functions.invoke("verificationReview", { verification_id: v.id, action, motivo });
      load();
    } catch (e) {
      alert(e?.response?.data?.error || e?.message || "Erro ao analisar verificação.");
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;
  if (error) return (
    <div className="space-y-3">
      <button onClick={() => navigate("/admin")} className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="w-4 h-4" /> Voltar</button>
      <p className="text-red-400">{error}</p>
    </div>
  );

  const u = data.user;
  const verifications = data.verifications || [];
  const latestV = verifications[0];
  const sosAlerts = data.sosAlerts || [];
  const sosResponders = data.sosResponders || [];
  const ratingsReceived = data.ratingsReceived || [];
  const ratingsGiven = data.ratingsGiven || [];
  const reportsRelated = data.reportsRelated || [];
  const reportsMade = data.reportsMade || [];
  const notifications = data.notifications || [];

  const avgRating = ratingsReceived.length ? (ratingsReceived.reduce((s, r) => s + r.rating, 0) / ratingsReceived.length).toFixed(1) : null;

  // Bloquear/desbloquear a conta: usuário bloqueado sai da lista de quem pode
  // ser notificado e ajudar em emergências (já filtrado no backend do SOS).
  const toggleBlock = async () => {
    const next = !u.bloqueado;
    try {
      await api.entities.User.update(u.id, { bloqueado: next });
      await log(next ? "Bloqueou usuário" : "Desbloqueou usuário");
      load();
    } catch (e) {
      alert(e?.message || "Erro ao atualizar o bloqueio.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate("/admin")} className="p-2 -ml-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-bold">Perfil administrativo</h1>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
        <UserAvatar user={u} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-bold truncate">{u.nome_completo || u.full_name}</p>
            {u.status_verificacao === "verificado" && <ShieldCheck className="w-4 h-4 text-green-400" />}
          </div>
          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
          <div className="flex gap-2 mt-1.5">
            <StatusBadge status={u.status_verificacao} />
            {u.bloqueado && <StatusBadge status="bloqueado" />}
            {u.role === "lider_estadual" && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-300">Líder</span>}
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return <button key={t.id} onClick={() => setTab(t.id)} className={`flex-shrink-0 px-3 h-9 rounded-full text-sm font-medium flex items-center gap-1.5 ${tab === t.id ? "bg-red-600 text-white" : "border border-border"}`}><Icon className="w-3.5 h-3.5" />{t.label}</button>;
        })}
      </div>

      {tab === "conta" && (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
          <Row label="Nome completo" value={u.nome_completo || u.full_name} />
          <Row label="Como prefere ser chamado" value={u.nome_preferido || "—"} />
          <Row label="E-mail" value={u.email} />
          <Row label="Telefone" value={<a href={`tel:${u.telefone}`} className="text-blue-400">{u.telefone || "—"}</a>} />
          <Row label="Data de cadastro" value={u.created_date ? formatDateTimeBR(u.created_date) : "Não disponível"} />
          <Row label="Status da conta" value={<StatusBadge status={u.status_verificacao} />} />
          <Row label="Bloqueio" value={u.bloqueado ? "Bloqueado" : "Ativo"} />
          <Row label="Último acesso" value="Não disponível" muted />
          <button
            onClick={toggleBlock}
            className={`w-full h-11 mt-3 rounded-2xl font-bold flex items-center justify-center gap-2 ${u.bloqueado ? "bg-green-600 hover:bg-green-700 text-white" : "bg-yellow-500/20 border border-yellow-500/40 text-yellow-200"}`}
          >
            {u.bloqueado ? "🔓 DESBLOQUEAR USUÁRIO" : "🔒 BLOQUEAR USUÁRIO"}
          </button>
          {isMainAdmin && (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-full h-12 mt-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center justify-center gap-2"
            >
              🔴 EXCLUIR CONTA
            </button>
          )}
        </div>
      )}

      {tab === "endereco" && (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
          <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> Endereço visível apenas ao Administrador Principal.</p>
          <Row label="CEP" value={u.cep || "Não disponível"} />
          <Row label="Rua" value={u.rua || "Não disponível"} />
          <Row label="Número" value={u.numero || "Não disponível"} />
          <Row label="Complemento" value={u.complemento || "Não disponível"} />
          <Row label="Bairro" value={u.bairro || "Não disponível"} />
          <Row label="Cidade" value={u.cidade || "Não disponível"} />
          <Row label="Estado" value={u.estado ? `${estadoNome(u.estado)} (${u.estado})` : "Não disponível"} />
          <Row label="Última atualização do endereço" value={u.updated_date ? formatDateTimeBR(u.updated_date) : "Não disponível"} muted />
        </div>
      )}

      {tab === "verificacao" && (
        <div className="space-y-3">
          {verifications.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma verificação enviada.</p>}
          {verifications.map((v) => (
            <div key={v.id} className="rounded-2xl border border-border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between items-center"><span className="font-medium">Status</span><StatusBadge status={v.status} /></div>
              <Row label="Nome informado" value={v.nome_verificacao || v.nome_completo || "—"} />
              <Row label="Nome cadastrado" value={u.nome_completo || u.full_name} />
              {v.nome_diverge && <p className="text-xs text-yellow-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Nome divergente do cadastro</p>}
              <Row label="CEP" value={v.cep || v.cep_verificacao || "—"} />
              <Row label="Estado" value={v.estado ? `${estadoNome(v.estado)} (${v.estado})` : "—"} />
              <Row label="Cidade" value={v.cidade || "—"} />
              <Row label="Bairro" value={v.bairro || "—"} />
              <Row label="Documento" value={v.documento_type === "cnh" ? "CNH" : v.documento_type === "outro" ? "Outro" : (v.documento || "—")} />
              <Row label="Termos aceitos" value={v.termos_aceitos ? `Sim (${v.termos_versao || "—"})` : "—"} />
              {v.termos_data && <Row label="Data do aceite" value={formatDateTimeBR(v.termos_data)} />}
              <div className="flex gap-2 flex-wrap py-1">
                {v.foto_frente && <DocThumb label="Frente" url={v.foto_frente} />}
                {v.foto_verso && <DocThumb label="Verso" url={v.foto_verso} />}
                {(v.foto_usuario || v.selfie_documento) && <DocThumb label="Foto usuário" url={v.foto_usuario || v.selfie_documento} />}
                {v.video_verificacao && <a href={v.video_verificacao} target="_blank" rel="noreferrer" className="text-blue-400 text-xs underline">Ver vídeo</a>}
              </div>
              <Row label="Data da solicitação" value={formatDateTimeBR(v.created_date)} />
              <Row label="Data da análise" value={formatDateTimeBR(v.data_analise) !== "—" ? formatDateTimeBR(v.data_analise) : (v.updated_date && v.status !== "pendente" ? formatDateTimeBR(v.updated_date) : "Não disponível")} />
              <Row label="Administrador responsável" value={v.admin_responsavel || "Não registrado"} muted />
              {v.motivo_reprovacao && <Row label="Motivo reprovação" value={v.motivo_reprovacao} />}
              <div className="flex gap-2 pt-2">
                <button onClick={() => reviewVerification(v, "aprovar")} className="flex-1 h-9 rounded-xl bg-green-600 text-white text-sm font-medium flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> Aprovar</button>
                <button onClick={() => reviewVerification(v, "reprovar")} className="flex-1 h-9 rounded-xl bg-red-600 text-white text-sm font-medium flex items-center justify-center gap-1"><XCircle className="w-4 h-4" /> Reprovar</button>
                <button onClick={() => reviewVerification(v, "nova")} className="flex-1 h-9 rounded-xl border border-border text-sm font-medium flex items-center justify-center gap-1"><RefreshCw className="w-4 h-4" /> Nova</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "sos" && (
        <div className="space-y-3">
          {sosAlerts.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma ocorrência SOS.</p>}
          {sosAlerts.map((a) => {
            const responders = sosResponders.filter((r) => r.emergency_id === a.id);
            const helped = responders.filter((r) => ["aceitou", "a_caminho", "chegou"].includes(r.status));
            const start = new Date(a.created_date).getTime();
            const end = a.resolved_at ? new Date(a.resolved_at).getTime() : null;
            const dur = end ? Math.round((end - start) / 60000) : null;
            return (
              <Link key={a.id} to={`/emergencia/${a.id}`} className="block rounded-2xl border border-border bg-card p-4 text-sm hover:bg-muted/40">
                <div className="flex justify-between items-start mb-1">
                  <p className="font-medium">{a.tipo}</p>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-xs text-muted-foreground">{formatDateTimeBR(a.created_date)}</p>
                {a.bairro && <p className="text-xs text-muted-foreground">Local: {a.bairro}</p>}
                <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                  <span>Notificados: {a.notificados_count || 0}</span>
                  <span>Respondentes: {responders.length}</span>
                  <span>Ajudaram: {helped.length}</span>
                  {dur != null && <span>Duração: {dur}min</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {tab === "avaliacoes" && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-card p-4 text-sm">
            <p className="text-xs text-muted-foreground">Nota média recebida</p>
            <p className="text-3xl font-bold">{avgRating ? `${avgRating} ★` : "Não disponível"}</p>
            <p className="text-xs text-muted-foreground mt-1">{ratingsReceived.length} avaliação(ões) recebida(s) • {ratingsGiven.length} dada(s)</p>
          </div>
          {ratingsReceived.length === 0 && ratingsGiven.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma avaliação.</p>}
          {ratingsReceived.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-3 text-sm">
              <div className="flex justify-between"><span className="font-medium">{r.rating} ★</span><span className="text-xs text-muted-foreground">{r.comment ? "" : ""}</span></div>
              {r.comment && <p className="text-xs text-muted-foreground mt-1">{r.comment}</p>}
              {r.tags?.length > 0 && <div className="flex flex-wrap gap-1 mt-1">{r.tags.map((t) => <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-muted">{t}</span>)}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === "denuncias" && (
        <div className="space-y-3">
          {reportsRelated.length === 0 && reportsMade.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Nenhuma denúncia relacionada.</p>}
          {reportsRelated.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-3 text-sm">
              <div className="flex justify-between items-start"><p className="font-medium">{r.category}</p><StatusBadge status={r.status} /></div>
              <p className="text-xs text-muted-foreground mt-1">Denúncia contra este usuário • {formatDateBR(r.created_date)}</p>
              {r.description && <p className="text-xs mt-1">{r.description}</p>}
            </div>
          ))}
          {reportsMade.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-3 text-sm">
              <div className="flex justify-between items-start"><p className="font-medium">{r.category}</p><StatusBadge status={r.status} /></div>
              <p className="text-xs text-muted-foreground mt-1">Denúncia feita por este usuário • {formatDateBR(r.created_date)}</p>
              {r.description && <p className="text-xs mt-1">{r.description}</p>}
            </div>
          ))}
        </div>
      )}

      {tab === "atividade" && (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
          <Row label="Data de cadastro" value={u.created_date ? formatDateTimeBR(u.created_date) : "Não disponível"} />
          <Row label="Última atualização de perfil" value={u.updated_date ? formatDateTimeBR(u.updated_date) : "Não disponível"} />
          <Row label="Última atualização de endereço" value={u.updated_date ? formatDateTimeBR(u.updated_date) : "Não disponível"} muted />
          <Row label="Última verificação" value={formatDateTimeBR(latestV?.updated_date)} />
          <Row label="SOS acionados" value={sosAlerts.length} />
          <Row label="Vezes que ajudou" value={u.vezes_ajudou ?? "Não disponível"} />
          <Row label="Alertas recebidos" value={notifications.length} />
          <Row label="Último acesso" value="Não disponível" muted />
        </div>
      )}

      <DeleteUserDialog user={u} open={confirmDelete} onOpenChange={setConfirmDelete} />
    </div>
  );
}

function Row({ label, value, muted }) {
  return (
    <div className="flex justify-between gap-3 py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={`text-right ${muted ? "text-muted-foreground/70" : ""}`}>{value}</span>
    </div>
  );
}

function DocThumb({ label, url: src }) {
  // Documento da pasta privada: abre com um link temporário.
  const url = usePrivateUrl(src);
  return (
    <a href={url || undefined} target="_blank" rel="noreferrer" className="block">
      <div className="w-20 h-20 rounded-xl overflow-hidden border border-border bg-muted/30">
        <PrivateImage src={src} alt={label} fittingType="fit" className="w-full h-full" />
      </div>
      <span className="block text-xs text-muted-foreground text-center mt-0.5">{label}</span>
    </a>
  );
}