import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { useGeolocation } from "@/hooks/useGeolocation";
import { countByDistance } from "@/lib/geo";
import SosFlow from "@/components/SosFlow";
import AlertCard from "@/components/AlertCard";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import { Image } from "@/components/ui/image";
import { MapPin, Users, AlertCircle, Phone, ShieldCheck, Signal, AlertTriangle, Megaphone } from "lucide-react";
import PullToRefresh from "@/components/PullToRefresh";

const BG_URL = `${import.meta.env.BASE_URL}images/home-bg.png`;
const COMMUNITY_URL = `${import.meta.env.BASE_URL}images/comunidade.png`;

const EMERGENCY_NUMBERS = [
  { name: "Polícia", number: "190", color: "bg-blue-600", ring: "ring-blue-400/30" },
  { name: "SAMU", number: "192", color: "bg-green-600", ring: "ring-green-400/30" },
  { name: "Bombeiros", number: "193", color: "bg-orange-600", ring: "ring-orange-400/30" },
];

export default function Home() {
  const [user, setUser] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [showSos, setShowSos] = useState(false);
  const [regionalAlerts, setRegionalAlerts] = useState([]);
  const [updatingLoc, setUpdatingLoc] = useState(false);
  const { coords, error } = useGeolocation();

  const loadData = async () => {
    const me = await api.auth.me();
    setUser(me);
    if (coords) {
      try {
        const res = await api.functions.invoke("sosNearbyDrivers", { lat: coords.latitude, lng: coords.longitude, radius: 15 });
        setNearby(res.data?.nearby || []);
      } catch (_) {
        setNearby([]);
      }
    }
    const rAlerts = await api.entities.RegionalAlert.filter({ estado: me.estado }, "-created_date", 4);
    setRegionalAlerts(rAlerts);
  };

  useEffect(() => {
    loadData();
  }, [coords?.latitude, coords?.longitude]);

  // Atualiza localização do usuário no banco
  useEffect(() => {
    if (coords && user?.id) {
      setUpdatingLoc(true);
      api.entities.User.update(user.id, {
        latitude: coords.latitude,
        longitude: coords.longitude,
        localizacao_atualizada: new Date().toISOString(),
      }).finally(() => setUpdatingLoc(false));
    }
  }, [coords?.latitude, coords?.longitude, user?.id]);

  const toggleAvailability = async () => {
    const next = !user.disponibilidade;
    setUser({ ...user, disponibilidade: next });
    await api.entities.User.update(user.id, { disponibilidade: next });
  };

  const buckets = coords ? countByDistance(nearby, coords.latitude, coords.longitude) : { ate1: 0, ate5: 0, ate15: 0 };
  const canUseSOS = user?.status_verificacao === "verificado";

  if (!user) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-white/20 border-t-red-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="relative">
      {/* Fundo de emergência (cidade à noite + overlay escuro) */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Image src={BG_URL} alt="" fittingType="fill" className="w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/70 to-black/90" />
        <div className="absolute inset-0 bg-red-950/30" />
      </div>

      <PullToRefresh onRefresh={loadData}>
      <div className="relative space-y-5">
        {/* Cabeçalho do usuário */}
        <div className="flex items-center gap-3 pt-1">
          {user.foto ? (
            <img src={user.foto} alt="" className="w-12 h-12 rounded-full object-cover ring-2 ring-white/20" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-lg font-bold text-white ring-2 ring-white/20">
              {(user.nome_preferido || user.nome_completo || "U")[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-white">{user.nome_preferido || user.nome_completo}</p>
            {user.status_verificacao === "verificado" ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs font-medium">
                  <ShieldCheck className="w-3 h-3" /> Verificado
                </span>
                <span className="text-xs text-white/50">Entregador verificado</span>
              </div>
            ) : (
              <StatusBadge status={user.status_verificacao} />
            )}
          </div>
        </div>

        {/* Aviso de verificação/assinatura */}
        {!canUseSOS && (
          <Link to="/verificacao" className="block rounded-2xl bg-yellow-500/10 border border-yellow-500/30 backdrop-blur-md p-4 text-sm active:scale-[0.99] transition">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-yellow-200">🔐 Verificação necessária</p>
                <p className="text-yellow-200/80 mt-0.5">Para utilizar as funcionalidades protegidas do SOS Entregador, conclua sua verificação de identidade. Toque para começar.</p>
              </div>
            </div>
          </Link>
        )}

        {/* Botão SOS 3D com pulsação */}
        <div className="flex flex-col items-center py-4">
          <button
            onClick={() => canUseSOS ? setShowSos(true) : null}
            disabled={!canUseSOS}
            className="relative w-56 h-56 rounded-full text-white font-bold flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 disabled:animate-none animate-sos-pulse"
            style={{ background: "radial-gradient(circle at 50% 35%, #ff5252, #d10000 65%, #7a0000)" }}
          >
            <span className="absolute inset-2 rounded-full border-2 border-white/25" />
            <span className="absolute inset-0 rounded-full bg-white/5" />
            <span className="relative flex flex-col items-center">
              <span className="text-xs tracking-[0.3em] opacity-80">SOS</span>
              <span className="text-5xl font-black tracking-tight drop-shadow-lg">SOS</span>
              <span className="text-xs font-semibold mt-1 tracking-wide opacity-90">PRECISO DE AJUDA</span>
            </span>
          </button>
          <p className="text-sm text-white/60 mt-4 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            Pressione somente em situações de emergência.
          </p>
        </div>

        {/* Localização + Entregadores ativos */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-red-500" />
              <span className="text-xs font-medium text-white/80">Minha localização</span>
            </div>
            {error ? (
              <p className="text-xs text-orange-400">Ative sua localização.</p>
            ) : coords ? (
              <>
                <p className="text-xs text-white/70 font-mono">{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</p>
                <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Precisão: Alta
                  {updatingLoc && <span className="text-white/40 ml-1">• atualizando</span>}
                </p>
              </>
            ) : (
              <p className="text-xs text-white/50">Obtendo localização...</p>
            )}
          </div>
          <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Signal className="w-4 h-4 text-red-500" />
              <span className="text-xs font-medium text-white/80">Entregadores ativos</span>
            </div>
            <p className="text-3xl font-black text-red-500">{nearby.length}</p>
            <p className="text-xs text-white/50 mt-0.5">próximos a você</p>
          </div>
        </div>

        {/* Disponibilidade */}
        <button
          onClick={toggleAvailability}
          className={`w-full rounded-2xl p-4 border backdrop-blur-md transition flex items-center justify-between ${user.disponibilidade ? "bg-green-500/10 border-green-500/40" : "bg-white/5 border-white/10"}`}
        >
          <div className="text-left">
            <p className="font-semibold text-white flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${user.disponibilidade ? "bg-green-400" : "bg-white/30"}`} />
              {user.disponibilidade ? "Disponível" : "Indisponível"}
            </p>
            <p className="text-xs text-white/50 mt-0.5">Estou disponível para ajudar outros entregadores</p>
          </div>
          <div className={`w-12 h-7 rounded-full p-1 transition ${user.disponibilidade ? "bg-green-500" : "bg-white/20"}`}>
            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${user.disponibilidade ? "translate-x-5" : ""}`} />
          </div>
        </button>

        {/* Entregadores próximos */}
        <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-red-500" />
            <span className="font-medium text-sm text-white/90">Entregadores próximos</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3">
              <p className="text-2xl font-black text-red-400">{buckets.ate1}</p>
              <p className="text-xs text-white/60 mt-0.5">Até 1 km</p>
            </div>
            <div className="rounded-xl bg-orange-500/10 border border-orange-500/20 p-3">
              <p className="text-2xl font-black text-orange-400">{buckets.ate5}</p>
              <p className="text-xs text-white/60 mt-0.5">Até 5 km</p>
            </div>
            <div className="rounded-xl bg-green-500/10 border border-green-500/20 p-3">
              <p className="text-2xl font-black text-green-400">{buckets.ate15}</p>
              <p className="text-xs text-white/60 mt-0.5">Até 15 km</p>
            </div>
          </div>
        </div>

        {/* Emergências oficiais */}
        <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">🚨</span>
            <p className="font-medium text-sm text-white/90">Emergências oficiais</p>
          </div>
          <p className="text-xs text-white/50 mb-3">Se sua vida estiver em risco imediato, ligue para os serviços oficiais.</p>
          <div className="grid grid-cols-3 gap-2">
            {EMERGENCY_NUMBERS.map((e) => (
              <a
                key={e.number}
                href={`tel:${e.number}`}
                className={`${e.color} text-white rounded-xl p-3 text-center font-bold flex flex-col items-center justify-center ring-1 ${e.ring} active:scale-95 transition`}
              >
                <Phone className="w-4 h-4 mb-1" />
                <span className="text-xs">{e.name}</span>
                <span className="text-lg">{e.number}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Alertas da minha região */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-sm text-white/90 flex items-center gap-2"><Megaphone className="w-4 h-4 text-blue-400" /> Alertas da minha região</span>
            <Link to="/alertas" className="text-xs text-blue-400">Ver todos</Link>
          </div>
          <div className="space-y-3">
            {regionalAlerts.length === 0 ? (
              <p className="text-xs text-white/50 rounded-2xl bg-white/5 border border-white/10 p-4 text-center">Nenhum alerta regional no momento.</p>
            ) : (
              regionalAlerts.map((a) => <AlertCard key={a.id} alert={a} />)
            )}
          </div>
        </div>

        {/* Mensagem de comunidade */}
        <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4 flex items-center gap-4 overflow-hidden">
          <div className="w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden">
            <Image src={COMMUNITY_URL} alt="União entre entregadores" fittingType="fill" className="w-full h-full" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm text-white">Entregadores protegendo entregadores.</p>
            <p className="text-xs text-white/50 mt-0.5">Juntos somos mais fortes!</p>
          </div>
        </div>
      </div>
      </PullToRefresh>

      {showSos && <SosFlow user={user} coords={coords} onClose={() => setShowSos(false)} />}
    </div>
  );
}