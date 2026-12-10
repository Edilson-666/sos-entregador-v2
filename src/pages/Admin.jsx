import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "@/api/client";
import StatusBadge from "@/components/StatusBadge";
import StatePicker, { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";
import StatCard from "@/components/admin/StatCard";
import StatesTable from "@/components/admin/StatesTable";
import StatesChart from "@/components/admin/StatesChart";
import GrowthChart from "@/components/admin/GrowthChart";
import SosChart from "@/components/admin/SosChart";
import BrazilMap from "@/components/admin/BrazilMap";
import LeaderAddPicker from "@/components/admin/LeaderAddPicker";
import BenefitsManager from "@/components/admin/BenefitsManager";
import SheetSelect from "@/components/SheetSelect";
import { brDayStart, brDaysAgoStart, brDateString, formatDateBR, formatDateTimeBR } from "@/lib/timezone";
import { Users, Shield, AlertTriangle, CheckCircle, XCircle, Search, Crown, Megaphone, ScrollText, UserCheck, UserX, Activity, ChevronRight, Bell, Send, RefreshCw } from "lucide-react";
import PrivateImage, { usePrivateUrl } from "@/components/PrivateImage";

const PERIODOS = [
  { id: "all", label: "Todo o período" },
  { id: "hoje", label: "Hoje" },
  { id: "7d", label: "7 dias" },
  { id: "30d", label: "30 dias" },
  { id: "3m", label: "3 meses" },
  { id: "6m", label: "6 meses" },
  { id: "12m", label: "12 meses" },
];

function pStart(p) {
  // Períodos respeitam a meia-noite do horário de Brasília
  if (p === "all") return null;
  if (p === "hoje") return brDayStart();
  const days = { "7d": 7, "30d": 30, "3m": 90, "6m": 180, "12m": 365 }[p];
  return brDaysAgoStart(days);
}

export default function Admin() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [regionalAlerts, setRegionalAlerts] = useState([]);
  const [leaderActions, setLeaderActions] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("todos");
  const [estadoFilter, setEstadoFilter] = useState("todos");
  const [periodo, setPeriodo] = useState("all");
  const [tab, setTab] = useState("dashboard");
  const [leaderPicker, setLeaderPicker] = useState(null);
  const [showAddLeader, setShowAddLeader] = useState(false);
  const [pushDevices, setPushDevices] = useState([]);
  const [pushLogs, setPushLogs] = useState([]);
  const [pushTestUser, setPushTestUser] = useState("");
  const [pushTestSending, setPushTestSending] = useState(false);
  const [pushTestResult, setPushTestResult] = useState(null);
  const [pushTestSound, setPushTestSound] = useState(true);
  const [pushTestVibration, setPushTestVibration] = useState(true);
  const [pushTestRadius, setPushTestRadius] = useState(15);
  const [pushTestRadiusMode, setPushTestRadiusMode] = useState(false);
  const [inviteCfg, setInviteCfg] = useState({ ativo: true, titulo: "", texto: "", link_template: `${window.location.origin}${import.meta.env.BASE_URL}?convite={user_id}`, start_date: "", end_date: "" });
  const [adminEmail, setAdminEmail] = useState("");
  const [alertsUser, setAlertsUser] = useState([]);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState("");

  useEffect(() => {
    api.auth.me().then(async (u) => {
      setMe(u);
      if (u.role !== "admin") return;
      setUsers(await api.entities.User.list("-created_date", 500));
      setAlerts(await api.entities.EmergencyAlert.list("-created_date", 500));
      setVerifications(await api.entities.IdentityVerification.list("-created_date", 500));
      setReports(await api.entities.Report.list("-created_date", 200));
      setRegionalAlerts(await api.entities.RegionalAlert.list("-created_date", 200));
      setLeaderActions(await api.entities.LeaderAction.list("-created_date", 200));
      setAdminLogs(await api.entities.AdminLog.list("-created_date", 200));
      setPushDevices(await api.entities.PushDevice.list("-created_date", 500));
      setPushLogs(await api.entities.PushLog.list("-created_date", 200));
      const settings = await api.entities.AppSetting.list("-created_date", 200);
      const raw = settings.find((s) => s.chave === "convite_mensagem")?.valor;
      if (raw) { try { const c = JSON.parse(raw); setInviteCfg((p) => ({ ...p, ...c, start_date: c.start_date || "", end_date: c.end_date || "" })); } catch {} }
      const ae = settings.find((s) => s.chave === "admin_email")?.valor;
      if (ae) setAdminEmail(ae);
      try {
        const ar = await api.functions.invoke("adminAlertsList", {});
        setAlertsUser(ar?.data?.alerts || []);
      } catch {}
    });
  }, []);

  // Tempo real: qualquer alteração em usuários (bloqueio, verificação, perfil)
  // reflete imediatamente na dashboard — inclusive ações de outros administradores.
  useEffect(() => {
    if (me?.role !== "admin") return;
    const unsub = api.entities.User.subscribe((event) => {
      if (event?.type === "update" && event?.data?.id) {
        const updated = event.data;
        setUsers((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      } else if (event?.type === "create") {
        api.entities.User.list("-created_date", 500).then(setUsers).catch(() => {});
      } else if (event?.type === "delete") {
        const delId = event?.data?.id || event?.id;
        if (delId) setUsers((prev) => prev.filter((x) => x.id !== delId));
      }
    });
    return unsub;
  }, [me?.id, me?.role]);

  const refresh = async () => {
    setUsers(await api.entities.User.list("-created_date", 500));
    setRegionalAlerts(await api.entities.RegionalAlert.list("-created_date", 200));
    setLeaderActions(await api.entities.LeaderAction.list("-created_date", 200));
    setAdminLogs(await api.entities.AdminLog.list("-created_date", 200));
    setPushDevices(await api.entities.PushDevice.list("-created_date", 500));
    setPushLogs(await api.entities.PushLog.list("-created_date", 200));
  };

  if (!me) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-600 rounded-full animate-spin" /></div>;
  if (me.role !== "admin") {
    return <div className="text-center py-16"><Shield className="w-10 h-10 mx-auto text-muted-foreground mb-2" /><p className="font-medium">Acesso restrito</p><p className="text-sm text-muted-foreground">Somente administradores.</p></div>;
  }

  const log = async (action, target_type, target_id) => {
    await api.entities.AdminLog.create({ admin_id: me.id, admin_name: me.full_name, action, target_type, target_id });
  };

  const leaders = users.filter((u) => u.role === "lider_estadual");
  const userEstadoMap = {};
  users.forEach((u) => { userEstadoMap[u.id] = u.estado; });

  // Escopo por estado
  const scopeUsers = estadoFilter === "todos" ? users : users.filter((u) => u.estado === estadoFilter);
  const scopeAlerts = estadoFilter === "todos" ? alerts : alerts.filter((a) => userEstadoMap[a.user_id] === estadoFilter);
  const scopeRegional = estadoFilter === "todos" ? regionalAlerts : regionalAlerts.filter((a) => a.estado === estadoFilter || a.estado === "TODOS");
  const scopeLeaders = estadoFilter === "todos" ? leaders : leaders.filter((l) => l.lider_todos_estados || (Array.isArray(l.lider_estados) && l.lider_estados.includes(estadoFilter)) || l.lider_estado === estadoFilter);

  const ps = pStart(periodo);
  const inPeriod = (d) => !ps || (d && new Date(d).getTime() >= ps);
  // "Hoje" e janelas de dias no horário de Brasília
  const today = brDateString();
  const d7 = brDaysAgoStart(7);
  const d30 = brDaysAgoStart(30);

  const stats = {
    total: scopeUsers.length,
    verificados: scopeUsers.filter((u) => u.status_verificacao === "verificado").length,
    pendentes: scopeUsers.filter((u) => u.status_verificacao === "pendente" || u.status_verificacao === "em_analise").length,
    reprovados: scopeUsers.filter((u) => u.status_verificacao === "reprovado").length,
    bloqueados: scopeUsers.filter((u) => u.bloqueado).length,
    ativos: scopeUsers.filter((u) => u.disponibilidade).length,
    novosCadastros: scopeUsers.filter((u) => inPeriod(u.created_date)).length,
    sosAcionados: scopeAlerts.filter((a) => inPeriod(a.created_date)).length,
    sosAtivos: scopeAlerts.filter((a) => !["resolvida", "cancelada"].includes(a.status)).length,
    encerrados: scopeAlerts.filter((a) => ["resolvida", "cancelada"].includes(a.status)).length,
    alertasTotal: scopeRegional.length,
    alertasHoje: scopeRegional.filter((a) => brDateString(a.created_date) === today).length,
    alertas7d: scopeRegional.filter((a) => new Date(a.created_date).getTime() >= d7).length,
    alertas30d: scopeRegional.filter((a) => new Date(a.created_date).getTime() >= d30).length,
    leadersTotal: scopeLeaders.length,
    leadersAtivos: scopeLeaders.filter((l) => l.lider_ativo).length,
    leadersInativos: scopeLeaders.filter((l) => !l.lider_ativo).length,
  };

  const pendingVerifications = verifications.filter((v) => v.status === "em_analise");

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
      setVerifications(await api.entities.IdentityVerification.list("-created_date", 500));
      setUsers(await api.entities.User.list("-created_date", 500));
    } catch (e) {
      alert(e?.response?.data?.error || e?.message || "Erro ao analisar verificação.");
    }
  };

  const toggleBlock = async (u) => {
    const next = !u.bloqueado;
    await api.entities.User.update(u.id, { bloqueado: next });
    log(next ? "Bloqueou usuário" : "Desbloqueou usuário", "User", u.id);
    setUsers(await api.entities.User.list("-created_date", 500));
  };

  const updateReport = async (r, status) => {
    await api.entities.Report.update(r.id, { status });
    log("Atualizou denúncia", "Report", r.id);
    setReports(await api.entities.Report.list("-created_date", 200));
  };

  const promoteLeader = (u) => setLeaderPicker({ user: u, isNew: true });
  const editLeaderStates = (l) => setLeaderPicker({ user: l, isNew: false });
  const fmtPerm = (u) => u.lider_todos_estados ? "Todos os estados" : (Array.isArray(u.lider_estados) && u.lider_estados.length ? u.lider_estados.map(estadoNome).join(", ") : (u.lider_estado || "Nenhum"));
  const saveLeaderStates = async (states, all) => {
    const u = leaderPicker.user;
    const antes = fmtPerm(u);
    await api.entities.User.update(u.id, { role: "lider_estadual", lider_estados: states, lider_todos_estados: all, lider_estado: states[0] || null, lider_ativo: u.lider_ativo ?? true });
    const depois = all ? "Todos os estados" : (states.length ? states.map(estadoNome).join(", ") : "Nenhum");
    const nomeLider = u.nome_completo || u.full_name || "—";
    log(leaderPicker.isNew ? `Nomeou líder estadual: ${nomeLider} — Estados: ${depois}` : `Alterou permissões do líder ${nomeLider} — Antes: ${antes} | Depois: ${depois}`, "User", u.id);
    setLeaderPicker(null);
    refresh();
  };
  const toggleLeaderActive = async (l) => { await api.entities.User.update(l.id, { lider_ativo: !l.lider_ativo }); log(l.lider_ativo ? "Desativou líder" : "Ativou líder", "User", l.id); refresh(); };
  const removeLeader = async (l) => { await api.entities.User.update(l.id, { role: "user", lider_ativo: false, lider_estado: null, lider_estados: [], lider_todos_estados: false }); log("Removeu líder", "User", l.id); refresh(); };

  const sendSosTestPush = async () => {
    setPushTestSending(true);
    setPushTestResult(null);
    try {
      let payload = { user_id: pushTestUser, sound: pushTestSound, vibration: pushTestVibration };
      if (pushTestRadiusMode && navigator.geolocation) {
        const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 60000 })).catch(() => null);
        if (pos) { payload.test_lat = pos.coords.latitude; payload.test_lng = pos.coords.longitude; payload.test_radius = pushTestRadius; }
        else { setPushTestSending(false); setPushTestResult("fail"); return; }
      }
      const r = await api.functions.invoke("sosTestPush", payload);
      setPushTestResult(r?.data?.ok ? "ok" : "fail");
      refresh();
    } catch { setPushTestResult("fail"); }
    setPushTestSending(false);
  };

  const sendAdminPush = async () => {
    if (!pushTestUser) return;
    setPushTestSending(true);
    setPushTestResult(null);
    try {
      const res = await api.functions.invoke("pushAdminTest", { user_id: pushTestUser });
      setPushTestResult(res.data?.ok ? "ok" : "fail");
      setPushLogs(await api.entities.PushLog.list("-created_date", 200));
    } catch (e) {
      setPushTestResult("fail");
    } finally {
      setPushTestSending(false);
    }
  };

  const saveConfig = async () => {
    setSavingConfig(true);
    setConfigMsg("");
    try {
      const settings = await api.entities.AppSetting.list("-created_date", 200);
      const conviteSetting = settings.find((s) => s.chave === "convite_mensagem");
      const emailSetting = settings.find((s) => s.chave === "admin_email");
      const payload = JSON.stringify({
        ativo: inviteCfg.ativo !== false,
        titulo: inviteCfg.titulo,
        texto: inviteCfg.texto,
        link_template: inviteCfg.link_template || `${window.location.origin}${import.meta.env.BASE_URL}?convite={user_id}`,
        start_date: inviteCfg.start_date || null,
        end_date: inviteCfg.end_date || null,
      });
      if (conviteSetting) await api.entities.AppSetting.update(conviteSetting.id, { valor: payload });
      else await api.entities.AppSetting.create({ chave: "convite_mensagem", valor: payload, tipo: "texto", descricao: "Mensagem de convite pós-verificação" });
      if (emailSetting) await api.entities.AppSetting.update(emailSetting.id, { valor: adminEmail });
      else await api.entities.AppSetting.create({ chave: "admin_email", valor: adminEmail, tipo: "texto", descricao: "E-mail do Administrador Principal" });
      log("Atualizou mensagem de convite / e-mail admin", "AppSetting", "convite_mensagem");
      setConfigMsg("Configuração salva com sucesso.");
    } catch (e) {
      setConfigMsg("Erro ao salvar: " + (e?.message || "desconhecido"));
    } finally {
      setSavingConfig(false);
    }
  };

  const removeAlert = async (id) => {
    if (!confirm("Remover este alerta de proximidade (moderação)?")) return;
    try {
      await api.functions.invoke("adminAlertRemove", { id });
      log("Removeu alerta de proximidade (moderação)", "ProximityAlert", id);
      const ar = await api.functions.invoke("adminAlertsList", {});
      setAlertsUser(ar?.data?.alerts || []);
    } catch (e) {
      alert(e?.message || "Erro ao remover alerta.");
    }
  };

  const filteredUsers = scopeUsers.filter((u) => {
    const s = search.toLowerCase();
    const matchesSearch = !s ||
      (u.nome_completo || u.full_name || "").toLowerCase().includes(s) ||
      (u.email || "").toLowerCase().includes(s) ||
      (u.telefone || "").toLowerCase().includes(s) ||
      (u.cep || "").toLowerCase().includes(s) ||
      (u.cidade || "").toLowerCase().includes(s) ||
      (u.estado || "").toLowerCase().includes(s);
    const matchesFilter = filter === "todos" ||
      (filter === "verificado" && u.status_verificacao === "verificado") ||
      (filter === "pendente" && (u.status_verificacao === "pendente" || u.status_verificacao === "em_analise")) ||
      (filter === "reprovado" && u.status_verificacao === "reprovado") ||
      (filter === "bloqueado" && u.bloqueado) ||
      (filter === "ativo" && u.disponibilidade) ||
      (filter === "lider" && u.role === "lider_estadual");
    return matchesSearch && matchesFilter;
  });

  const leaderAlertsCount = (l) => regionalAlerts.filter((a) => a.leader_id === l.id);
  const tabs = [
    { id: "dashboard", label: "Dashboard" },
    { id: "usuarios", label: "Usuários" },
    { id: "estados", label: "Estados" },
    { id: "lideres", label: "Líderes" },
    { id: "verificacao", label: "Verificações" },
    { id: "ocorrencias", label: "Ocorrências" },
    { id: "alertas", label: "Alertas" },
    { id: "alertas_usuario", label: "Alertas usuário" },
    { id: "beneficios", label: "Benefícios" },
    { id: "denuncias", label: "Denúncias" },
    { id: "config", label: "Config" },
    { id: "logs", label: "Logs" },
    { id: "push", label: "Push" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Painel Administrativo</h1>

      {/* Filtros globais */}
      <div className="grid grid-cols-2 gap-2">
        <SheetSelect
          value={estadoFilter}
          onChange={setEstadoFilter}
          options={[{ value: "todos", label: "Todos os estados" }, ...ESTADOS_LIST.map(([uf, nome]) => ({ value: uf, label: `${nome} (${uf})` }))]}
          buttonClassName="h-10 rounded-xl"
          title="Estado"
        />
        <SheetSelect
          value={periodo}
          onChange={setPeriodo}
          options={PERIODOS.map((p) => ({ value: p.id, label: p.label }))}
          buttonClassName="h-10 rounded-xl"
          title="Período"
        />
      </div>
      {estadoFilter !== "todos" && <p className="text-xs text-muted-foreground">Filtrando por: <strong className="text-foreground">{estadoNome(estadoFilter)}</strong></p>}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex-shrink-0 px-3.5 h-9 rounded-full text-sm font-medium ${tab === t.id ? "bg-red-600 text-white" : "border border-border"}`}>{t.label}</button>
        ))}
      </div>

      {tab === "dashboard" && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">USUÁRIOS</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <StatCard icon={Users} label="Total de usuários" value={stats.total} />
              <StatCard icon={CheckCircle} label="Verificados" value={stats.verificados} color="text-green-400" />
              <StatCard icon={Shield} label="Pendentes" value={stats.pendentes} color="text-yellow-400" />
              <StatCard icon={XCircle} label="Reprovados" value={stats.reprovados} color="text-red-400" />
              <StatCard icon={UserX} label="Bloqueados" value={stats.bloqueados} color="text-red-400" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">ATIVIDADE</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <StatCard icon={Activity} label="Usuários ativos" value={stats.ativos} color="text-blue-400" />
              <StatCard icon={UserCheck} label="Novos cadastros" value={stats.novosCadastros} color="text-blue-400" sub={PERIODOS.find((p) => p.id === periodo).label} />
              <StatCard icon={AlertTriangle} label="SOS acionados" value={stats.sosAcionados} color="text-red-400" sub={PERIODOS.find((p) => p.id === periodo).label} />
              <StatCard icon={AlertTriangle} label="SOS ativos" value={stats.sosAtivos} color="text-orange-400" />
              <StatCard icon={CheckCircle} label="SOS encerrados" value={stats.encerrados} color="text-green-400" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">COMUNICAÇÃO</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard icon={Megaphone} label="Alertas enviados" value={stats.alertasTotal} color="text-blue-400" />
              <StatCard icon={Megaphone} label="Alertas hoje" value={stats.alertasHoje} color="text-orange-400" />
              <StatCard icon={Megaphone} label="Últimos 7 dias" value={stats.alertas7d} color="text-blue-400" />
              <StatCard icon={Megaphone} label="Últimos 30 dias" value={stats.alertas30d} color="text-blue-400" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">LÍDERES</p>
            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={Crown} label="Total de líderes" value={stats.leadersTotal} color="text-yellow-400" />
              <StatCard icon={CheckCircle} label="Líderes ativos" value={stats.leadersAtivos} color="text-green-400" />
              <StatCard icon={XCircle} label="Líderes inativos" value={stats.leadersInativos} color="text-muted-foreground" />
            </div>
          </div>
          <GrowthChart users={scopeUsers} verifications={verifications} />
          <SosChart alerts={scopeAlerts} users={users} />
        </div>
      )}

      {tab === "usuarios" && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, e-mail, telefone, CEP, cidade ou estado..." className="w-full h-10 pl-10 pr-3 rounded-xl border border-border bg-card text-sm" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["todos", "verificado", "pendente", "reprovado", "bloqueado", "ativo", "lider"].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`flex-shrink-0 px-3 h-8 rounded-full text-xs font-medium capitalize ${filter === f ? "bg-red-600 text-white" : "border border-border"}`}>{f}</button>
            ))}
          </div>
          {filteredUsers.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum usuário encontrado.</p>}
          {filteredUsers.map((u) => (
            <div key={u.id} className="rounded-2xl border border-border bg-card p-3 hover:bg-muted/40 flex items-center gap-3">
              <button onClick={() => navigate(`/admin/usuario/${u.id}`)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-sm font-bold flex-shrink-0">{(u.nome_completo || u.full_name || "U")[0]}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{u.nome_completo || u.full_name}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.email} • {u.cidade || "—"} / {u.estado || "—"}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <StatusBadge status={u.status_verificacao} />
                    {u.bloqueado && <StatusBadge status="bloqueado" />}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </button>
              <button
                onClick={() => toggleBlock(u)}
                className={`text-xs px-3 h-9 rounded-full flex-shrink-0 font-medium ${u.bloqueado ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"}`}
              >
                {u.bloqueado ? "Desbloquear" : "Bloquear"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "estados" && (
        <div className="space-y-4">
          <StatesTable users={users} onSelect={(uf) => { setEstadoFilter(uf); setTab("usuarios"); }} />
          <StatesChart users={users} />
          <BrazilMap users={users} alerts={alerts} regionalAlerts={regionalAlerts} leaders={leaders} />
        </div>
      )}

      {tab === "lideres" && (
        <div className="space-y-3">
          <button onClick={() => setShowAddLeader(true)} className="w-full h-11 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2"><Crown className="w-4 h-4" /> Adicionar Líder</button>
          {leaders.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum líder cadastrado. Toque em "Adicionar Líder" para promover um usuário.</p>}
          {leaders.map((l) => {
            const la = leaderAlertsCount(l);
            const la30 = la.filter((a) => new Date(a.created_date).getTime() >= d30);
            const reach = la.reduce((s, a) => s + (a.destinatarios_estimados || 0), 0);
            const lastAlert = la.sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];
            return (
              <div key={l.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/15 flex items-center justify-center flex-shrink-0"><Crown className="w-5 h-5 text-yellow-300" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{l.nome_completo || l.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{l.email}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${l.lider_ativo ? "bg-green-500/15 text-green-300" : "bg-muted text-muted-foreground"}`}>{l.lider_ativo ? "Ativo" : "Inativo"}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-1">
                  {l.lider_todos_estados ? <span className="text-green-400 font-medium">Acesso a todos os estados</span> : (l.lider_estados?.length ? l.lider_estados.map(estadoNome).join(", ") : (l.lider_estado || "—"))}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-2 mb-3">
                  <span>Alertas enviados: <strong className="text-foreground">{la.length}</strong></span>
                  <span>Últimos 30 dias: <strong className="text-foreground">{la30.length}</strong></span>
                  <span>Alcançados (estimado): <strong className="text-foreground">{reach.toLocaleString("pt-BR")}</strong></span>
                  <span>Último alerta: <strong className="text-foreground">{formatDateBR(lastAlert?.created_date)}</strong></span>
                  <span>Criado em: <strong className="text-foreground">{formatDateBR(l.created_date)}</strong></span>
                  <span>Última atividade: <strong className="text-foreground">{formatDateBR(l.updated_date)}</strong></span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => editLeaderStates(l)} className="text-xs px-3 py-1.5 rounded-full bg-blue-500/15 text-blue-300">Alterar estados</button>
                  <button onClick={() => toggleLeaderActive(l)} className="text-xs px-3 py-1.5 rounded-full bg-yellow-500/15 text-yellow-300">{l.lider_ativo ? "Desativar" : "Ativar"}</button>
                  <button onClick={() => toggleBlock(l)} className={`text-xs px-3 py-1.5 rounded-full ${l.bloqueado ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"}`}>{l.bloqueado ? "Desbloquear" : "Bloquear"}</button>
                  <button onClick={() => removeLeader(l)} className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground">Remover líder</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "verificacao" && (
        <div className="space-y-3">
          <ProtectOldDocuments
            verifications={verifications}
            onDone={async () => setVerifications(await api.entities.IdentityVerification.list("-created_date", 500))}
          />
          {pendingVerifications.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma verificação pendente.</p>}
          {pendingVerifications.map((v) => (
            <div key={v.id} className="rounded-2xl border border-border bg-card p-4 space-y-2">
              <div className="flex justify-between items-center">
                <p className="font-medium text-sm">{v.user_name || v.nome_verificacao || v.nome_completo}</p>
                <StatusBadge status={v.status} />
              </div>
              {v.nome_diverge && <p className="text-xs text-yellow-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Nome divergente do cadastro</p>}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <Info label="CEP" value={v.cep || v.cep_verificacao} />
                <Info label="Estado" value={v.estado ? `${estadoNome(v.estado)} (${v.estado})` : "—"} />
                <Info label="Cidade" value={v.cidade} />
                <Info label="Bairro" value={v.bairro} />
                <Info label="Documento" value={v.documento_type === "cnh" ? "CNH" : v.documento_type === "outro" ? "Outro" : (v.documento || "—")} />
                <Info label="Solicitação" value={formatDateTimeBR(v.created_date)} />
              </div>
              <div className="flex gap-2 flex-wrap">
                {v.foto_frente && <DocThumb label="Frente" url={v.foto_frente} />}
                {v.foto_verso && <DocThumb label="Verso" url={v.foto_verso} />}
                {(v.foto_usuario || v.selfie_documento) && <DocThumb label="Foto usuário" url={v.foto_usuario || v.selfie_documento} />}
              </div>
              <button onClick={() => navigate(`/admin/usuario/${v.user_id}`)} className="text-xs text-muted-foreground underline">Ver perfil completo</button>
              <div className="flex gap-2 pt-1">
                <button onClick={() => reviewVerification(v, "aprovar")} className="flex-1 h-9 rounded-xl bg-green-600 text-white text-sm font-medium flex items-center justify-center gap-1"><CheckCircle className="w-4 h-4" /> Aprovar</button>
                <button onClick={() => reviewVerification(v, "reprovar")} className="flex-1 h-9 rounded-xl bg-red-600 text-white text-sm font-medium flex items-center justify-center gap-1"><XCircle className="w-4 h-4" /> Reprovar</button>
                <button onClick={() => reviewVerification(v, "nova")} className="flex-1 h-9 rounded-xl border border-border text-sm font-medium flex items-center justify-center gap-1"><RefreshCw className="w-4 h-4" /> Nova</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "ocorrencias" && (
        <div className="space-y-3">
          {scopeAlerts.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma ocorrência.</p>}
          {scopeAlerts.slice(0, 100).map((a) => (
            <button key={a.id} onClick={() => navigate(`/admin/usuario/${a.user_id}`)} className="w-full text-left rounded-2xl border border-border bg-card p-3 hover:bg-muted/40">
              <div className="flex justify-between items-start mb-1">
                <p className="font-medium text-sm">{a.tipo}</p>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-xs text-muted-foreground">{formatDateTimeBR(a.created_date)} • {a.user_name}</p>
              <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                <span>Notificados: {a.notificados_count || 0}</span>
                <span>Ajudaram: {a.aceitaram_count || 0}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === "alertas" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <StatCard icon={Megaphone} label="Total" value={scopeRegional.length} color="text-blue-400" />
            <StatCard icon={Megaphone} label="Hoje" value={stats.alertasHoje} color="text-orange-400" />
            <StatCard icon={Users} label="Alcançados (est.)" value={scopeRegional.reduce((s, a) => s + (a.destinatarios_estimados || 0), 0)} color="text-purple-400" />
          </div>
          {scopeRegional.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum alerta regional.</p>}
          {scopeRegional.map((a) => (
            <Link key={a.id} to={`/alerta/${a.id}`} className="block rounded-2xl border border-border bg-card p-3 hover:bg-muted/40">
              <div className="flex justify-between items-start">
                <p className="text-sm font-medium">{a.titulo}</p>
                <span className="text-xs text-muted-foreground">{a.tipo}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{formatDateTimeBR(a.created_date)} • {a.leader_name}</p>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
                <span>{a.area_mode === "brasil" || a.estado === "TODOS" ? "Todo o Brasil" : estadoNome(a.estado)}{a.cidade ? ` • ${a.cidade}` : ""}</span>
                {a.area_mode === "raio" && <span>Raio: {a.raio_km}km</span>}
                <span>~{a.destinatarios_estimados || 0} destinatários</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === "denuncias" && (
        <div className="space-y-3">
          {reports.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma denúncia.</p>}
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-card p-3">
              <div className="flex justify-between items-start mb-1">
                <p className="font-medium text-sm">{r.category}</p>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-muted-foreground">Denunciado: {r.reported_user_name || "—"} • {formatDateBR(r.created_date)}</p>
              {r.description && <p className="text-sm mt-1">{r.description}</p>}
              <SheetSelect
                value={r.status}
                onChange={(v) => updateReport(r, v)}
                options={[{ value: "aberta", label: "Aberta" }, { value: "em_analise", label: "Em análise" }, { value: "resolvida", label: "Resolvida" }, { value: "arquivada", label: "Arquivada" }]}
                buttonClassName="mt-2 w-full h-9 rounded-xl text-xs"
                title="Status da denúncia"
              />
            </div>
          ))}
        </div>
      )}

      {tab === "beneficios" && (
        <BenefitsManager />
      )}

      {tab === "alertas_usuario" && (
        <div className="space-y-3">
          {alertsUser.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Ainda não existem dados suficientes.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard icon={Megaphone} label="Total de alertas" value={alertsUser.length} color="text-yellow-400" />
                <StatCard icon={AlertTriangle} label="Ativos" value={alertsUser.filter((a) => a.status === "ativo").length} color="text-green-400" />
                <StatCard icon={CheckCircle} label="Encerrados" value={alertsUser.filter((a) => a.status === "encerrado").length} color="text-blue-400" />
                <StatCard icon={XCircle} label="Expirados" value={alertsUser.filter((a) => a.status === "expirado").length} color="text-muted-foreground" />
              </div>
              {alertsUser.map((a) => (
                <div key={a.id} className="rounded-2xl border border-border bg-card p-3 space-y-1.5">
                  <div className="flex items-center gap-2">
                    {a.user_foto ? <img src={a.user_foto} alt="" className="w-7 h-7 rounded-full object-cover" /> : <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold">{(a.user_name || "E")[0]}</div>}
                    <span className="text-sm font-medium flex-1 truncate">{a.user_name}</span>
                    {a.user_verificado && <span className="text-xs text-green-500">✓</span>}
                    <StatusBadge status={a.status} />
                  </div>
                  {a.message && <p className="text-sm line-clamp-2">{a.message}</p>}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{a.has_audio ? "🎤 áudio" : "✍️ texto"}</span>
                    <span>🟡 {a.radius_meters >= 1000 ? "1 km" : "500 m"}</span>
                    <span>{a.cidade || "—"}/{a.estado || "—"}</span>
                    <span>{formatDateTimeBR(a.created_date)}</span>
                    <span>Notificados: {a.recipients_count || 0}</span>
                    <span>👁️ {a.views_count || 0}</span>
                    <span>👍 {a.likes_count || 0}</span>
                    <span>🙏 {a.thanks_count || 0}</span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => navigate(`/alerta-proximidade/${a.id}`)} className="text-xs px-3 py-1.5 rounded-full bg-blue-500/15 text-blue-300">Abrir detalhe</button>
                    <button onClick={() => removeAlert(a.id)} className="text-xs px-3 py-1.5 rounded-full bg-red-500/15 text-red-300">Remover (moderação)</button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {tab === "config" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="font-medium text-sm flex items-center gap-2"><Megaphone className="w-4 h-4 text-yellow-500" /> Mensagem de convite (após verificação)</p>
            <p className="text-xs text-muted-foreground">Exibida automaticamente quando um usuário envia a verificação. Persiste até você alterar ou desativar. Use <code className="bg-muted px-1 rounded">{"{user_id}"}</code> no link para o identificador individual.</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={inviteCfg.ativo !== false} onChange={(e) => setInviteCfg((c) => ({ ...c, ativo: e.target.checked }))} className="w-4 h-4 accent-red-600" />
              Ativar mensagem de convite
            </label>
            <div>
              <label className="text-sm font-medium">Título</label>
              <input value={inviteCfg.titulo || ""} onChange={(e) => setInviteCfg((c) => ({ ...c, titulo: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl bg-background border border-input text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium">Texto</label>
              <textarea value={inviteCfg.texto || ""} onChange={(e) => setInviteCfg((c) => ({ ...c, texto: e.target.value }))} rows={4} className="mt-1 w-full p-3 rounded-xl bg-background border border-input text-sm resize-none" />
            </div>
            <div>
              <label className="text-sm font-medium">Link de convite (modelo)</label>
              <input value={inviteCfg.link_template || ""} onChange={(e) => setInviteCfg((c) => ({ ...c, link_template: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl bg-background border border-input text-sm font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium">Início (opcional)</label>
                <input type="date" value={inviteCfg.start_date || ""} onChange={(e) => setInviteCfg((c) => ({ ...c, start_date: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl bg-background border border-input text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium">Término (opcional)</label>
                <input type="date" value={inviteCfg.end_date || ""} onChange={(e) => setInviteCfg((c) => ({ ...c, end_date: e.target.value }))} className="mt-1 w-full h-10 px-3 rounded-xl bg-background border border-input text-sm" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="font-medium text-sm flex items-center gap-2"><Bell className="w-4 h-4 text-red-500" /> E-mail do Administrador Principal</p>
            <p className="text-xs text-muted-foreground">Recebe notificações automáticas de nova verificação e de SOS acionado.</p>
            <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="admin@sosentregador.app" className="w-full h-10 px-3 rounded-xl bg-background border border-input text-sm" />
            <p className="text-xs text-muted-foreground">⚠️ O envio para um endereço que não seja usuário cadastrado requer plano pago + domínio próprio conectado ao app. Cadastre o administrador como usuário do app para garantir a entrega.</p>
          </div>

          <button onClick={saveConfig} disabled={savingConfig} className="w-full h-12 rounded-2xl bg-red-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-40">
            {savingConfig ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-5 h-5" />} Salvar configuração
          </button>
          {configMsg && <p className={`text-sm text-center ${configMsg.includes("sucesso") ? "text-green-400" : "text-red-400"}`}>{configMsg}</p>}
        </div>
      )}

      {tab === "logs" && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-1"><ScrollText className="w-4 h-4" /> Log administrativo</p>
            <div className="space-y-2">
              {adminLogs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum log.</p>}
              {adminLogs.map((l) => (
                <div key={l.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                  <p className="font-medium text-sm">{l.admin_name || "Administrador"}</p>
                  <p className="text-muted-foreground mt-0.5">{l.action} {l.target_type ? `• ${l.target_type}` : ""} {l.target_id ? `• ${l.target_id.slice(-6)}` : ""}</p>
                  <p className="text-muted-foreground">{formatDateTimeBR(l.created_date)}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-1"><Crown className="w-4 h-4" /> Auditoria de líderes</p>
            <div className="space-y-2">
              {leaderActions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhuma ação.</p>}
              {leaderActions.map((l) => (
                <div key={l.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                  <p className="font-medium text-sm">{l.leader_name} • {l.estado}</p>
                  <p className="text-muted-foreground mt-0.5">{l.action} — {l.alert_tipo || ""} {l.regiao ? `(${l.regiao})` : ""}</p>
                  <p className="text-muted-foreground">~{l.destinatarios_estimados || 0} dest. • {formatDateTimeBR(l.created_date)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "push" && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">ESTATÍSTICAS DE PUSH</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <StatCard icon={Bell} label="Usuários com push ativo" value={new Set(pushDevices.filter((d) => d.active).map((d) => d.user_id)).size} color="text-green-400" />
              <StatCard icon={Send} label="Dispositivos ativos" value={pushDevices.filter((d) => d.active).length} color="text-blue-400" />
              <StatCard icon={Send} label="Push enviados" value={pushLogs.filter((l) => l.status === "enviado").length} color="text-blue-400" />
              <StatCard icon={XCircle} label="Falhas" value={pushLogs.filter((l) => l.status === "falha").length} color="text-red-400" />
              <StatCard icon={Users} label="Sem dispositivo" value={pushLogs.filter((l) => l.status === "sem_dispositivo").length} color="text-muted-foreground" />
              <StatCard icon={Activity} label="Último push" value={formatDateBR(pushLogs[0]?.created_date)} color="text-muted-foreground" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="font-medium text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-red-500" /> 🧪 Testar alerta SOS</p>
            <p className="text-xs text-muted-foreground">Envia um alerta de TESTE (sem criar ocorrência real e sem afetar estatísticas).</p>
            <SheetSelect
              value={pushTestUser}
              onChange={setPushTestUser}
              options={[{ value: "", label: "Selecione um usuário/dispositivo..." }, ...users.map((u) => ({ value: u.id, label: `${u.nome_completo || u.full_name} — ${u.email}` }))]}
              buttonClassName="w-full h-10 rounded-xl"
              title="Usuário"
            />

            <label className="flex items-center gap-2 text-sm py-1">
              <input type="checkbox" checked={pushTestRadiusMode} onChange={(e) => setPushTestRadiusMode(e.target.checked)} className="w-4 h-4 accent-red-600" />
              <span>Enviar para todos os entregadores verificados próximos (usa minha localização)</span>
            </label>
            {pushTestRadiusMode && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Raio de teste:</span>
                <input type="number" min={1} max={100} value={pushTestRadius} onChange={(e) => setPushTestRadius(Number(e.target.value) || 15)} className="w-20 h-9 px-2 rounded-xl border border-border bg-background text-sm" />
                <span className="text-muted-foreground">km</span>
              </div>
            )}

            <div className="flex items-center gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={pushTestSound} onChange={(e) => setPushTestSound(e.target.checked)} className="w-4 h-4 accent-red-600" /> Som</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={pushTestVibration} onChange={(e) => setPushTestVibration(e.target.checked)} className="w-4 h-4 accent-red-600" /> Vibração</label>
            </div>

            <button onClick={sendSosTestPush} disabled={(!pushTestUser && !pushTestRadiusMode) || pushTestSending} className="w-full h-11 rounded-xl bg-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40">
              {pushTestSending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />} ENVIAR ALERTA DE TESTE
            </button>
            {pushTestResult === "ok" && <p className="text-xs text-green-400">🟢 Alerta de teste enviado. A notificação aparece como "🧪 TESTE — SOS ENTREGADOR".</p>}
            {pushTestResult === "fail" && <p className="text-xs text-red-400">🔴 Falha no envio. Verifique se o alvo possui dispositivo push ativo (e, no raio, se a geolocalização foi permitida).</p>}
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
            <p className="font-medium text-sm flex items-center gap-2"><Bell className="w-4 h-4" /> Teste simples (push genérico)</p>
            <p className="text-xs text-muted-foreground">Push comum para validar o registro do dispositivo de um usuário.</p>
            <button onClick={sendAdminPush} disabled={!pushTestUser || pushTestSending} className="w-full h-10 rounded-xl border border-border text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-40">
              <Send className="w-4 h-4" /> Enviar push simples
            </button>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">LOG DE PUSH</p>
            <div className="space-y-2">
              {pushLogs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum push enviado.</p>}
              {pushLogs.slice(0, 50).map((l) => (
                <div key={l.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                  <div className="flex justify-between items-start">
                    <p className="font-medium text-sm">{l.title || l.push_type}</p>
                    <span className={l.status === "enviado" ? "text-green-400" : l.status === "falha" ? "text-red-400" : "text-muted-foreground"}>{l.status} • {l.channel || "—"}</span>
                  </div>
                  <p className="text-muted-foreground mt-0.5">{l.push_type} • {formatDateTimeBR(l.created_date)}{l.error ? ` • ${l.error}` : ""}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAddLeader && (
        <LeaderAddPicker
          users={users}
          onClose={() => setShowAddLeader(false)}
          onPick={(u) => { setShowAddLeader(false); promoteLeader(u); }}
        />
      )}

      {leaderPicker && (
        <StatePicker
          selected={leaderPicker.user.lider_estados || []}
          allowAll
          allEnabled={leaderPicker.user.lider_todos_estados}
          onSave={(states, all) => saveLeaderStates(states, all)}
          onClose={() => setLeaderPicker(null)}
        />
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="flex justify-between gap-2 py-0.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value || "—"}</span>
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

// Documentos enviados antes da pasta privada ficam com link público.
// Este cartão aparece só enquanto existir algum, e move todos de uma vez.
const OLD_DOC_FIELDS = ["foto_frente", "foto_verso", "foto_usuario", "foto_documento", "selfie_documento", "video_verificacao"];
function ProtectOldDocuments({ verifications, onDone }) {
  const [running, setRunning] = useState(false);
  const count = verifications.filter((v) =>
    OLD_DOC_FIELDS.some((f) => typeof v[f] === "string" && v[f].includes("/storage/v1/object/public/uploads/"))
  ).length;
  if (!count) return null;

  const run = async () => {
    setRunning(true);
    try {
      for (let i = 0; i < 40; i++) {
        const r = await api.functions.invoke("adminProtectDocuments", {});
        const d = r?.data || {};
        if (d.errors?.length) console.warn("[documentos]", d.errors);
        if (!d.remaining || !d.moved) break;
      }
      await onDone();
      alert("Pronto! Os documentos antigos agora estão na pasta privada.");
    } catch (e) {
      alert(e?.message || "Não foi possível mover os documentos. Tente de novo.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
      <p className="text-sm font-semibold">🔒 {count} cadastro(s) com documentos na pasta pública</p>
      <p className="text-xs text-muted-foreground">São documentos enviados antes da pasta privada existir. Toque no botão para protegê-los. Só você vai conseguir abrir.</p>
      <button onClick={run} disabled={running} className="w-full h-10 rounded-xl bg-amber-500 text-amber-950 font-bold text-sm disabled:opacity-50">
        {running ? "Protegendo..." : "Proteger documentos antigos"}
      </button>
    </div>
  );
}
