import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/api/client";
import { Home, Gift, User as UserIcon, Settings, Shield, Bell, Crown, Megaphone } from "lucide-react";
import SosAlarmOverlay from "@/components/SosAlarmOverlay";
import AlertAlarmOverlay from "@/components/AlertAlarmOverlay";
import { cn } from "@/lib/utils";
import { useLocationSync } from "@/hooks/useLocationSync";
import AvailabilityModeManager from "@/components/AvailabilityModeManager";

const navItems = [
  { to: "/", label: "Início", icon: Home },
  { to: "/alertas-proximidade", label: "Alertas", icon: Megaphone },
  { to: "/beneficios", label: "Benefícios", icon: Gift },
  { to: "/perfil", label: "Perfil", icon: UserIcon },
  { to: "/config", label: "Config", icon: Settings },
];

export default function AppLayout() {
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const [sosNotif, setSosNotif] = useState(null);
  const [benefitBadge, setBenefitBadge] = useState(0);
  const [alertBadge, setAlertBadge] = useState(0);
  const [alertNotif, setAlertNotif] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
  }, []);

  // Mantém a localização em dia para o SOS chegar a quem está perto de verdade.
  useLocationSync(user);

  // As notificações do aplicativo usam exclusivamente FCM nativo.
  // Não há Web Push, Service Worker ou PushManager neste app.

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get("convite");
    if (c) {
      try { localStorage.setItem("convite_ref", c); } catch {}
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let unsub;
    const load = async () => {
      const list = await api.entities.Notification.filter({ user_id: user.id, read: false });
      setUnread(list.length);
    };
    load();
    unsub = api.entities.Notification.subscribe((event) => {
      load();
      if (event?.type === "create" && event?.data?.type === "sos_proximo" && event?.data?.user_id === user.id) {
        setSosNotif(event.data);
      }
      if (event?.type === "create" && event?.data?.type === "beneficio_novo" && event?.data?.user_id === user.id) {
        refreshBenefitBadge();
      }
    });
    return unsub;
  }, [user?.id]);

  const refreshBenefitBadge = () => {
    api.functions.invoke("benefitList", {})
      .then((r) => setBenefitBadge(r?.data?.new_count || 0))
      .catch(() => {});
  };
  useEffect(() => {
    refreshBenefitBadge();
  }, [location.pathname]);

  useEffect(() => {
    if (!user?.id) return;
    const unsub = api.entities.Benefit.subscribe((event) => {
      if (event?.type === "create" || event?.type === "update") refreshBenefitBadge();
    });
    return unsub;
  }, [user?.id]);

  const refreshAlertBadge = () => {
    api.functions.invoke("proximityAlertList", { markRead: false })
      .then((r) => setAlertBadge(r?.data?.new_count || 0))
      .catch(() => {});
  };
  useEffect(() => { refreshAlertBadge(); }, [location.pathname]);
  useEffect(() => {
    if (!user?.id) return;
    const unsub = api.entities.ProximityAlertRecipient.subscribe((event) => {
      if (event?.type === "create" && event?.data?.user_id === user.id) {
        refreshAlertBadge();
        setAlertNotif(event.data);
      } else if (event?.type === "update") {
        refreshAlertBadge();
      }
    });
    return unsub;
  }, [user?.id]);

  const isAdmin = user?.role === "admin";
  const isLeader = user?.role === "lider_estadual";
  const isMainTab = navItems.some((i) => i.to === location.pathname);
  const tabStacks = useRef({});
  const currentTabOf = (pathname) =>
    pathname === "/"
      ? "/"
      : navItems.find((i) => i.to !== "/" && (pathname === i.to || pathname.startsWith(i.to + "/")))?.to ?? null;

  useEffect(() => {
    const t = currentTabOf(location.pathname);
    if (t) tabStacks.current[t] = location.pathname;
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <AvailabilityModeManager user={user} />
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          {isMainTab ? (
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm">SOS</div>
              <span className="font-bold text-sm text-foreground">SOS Entregador</span>
            </Link>
          ) : (
            <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 -ml-1 py-1 pr-2">
              <span className="text-2xl leading-none">‹</span><span className="font-bold text-sm text-foreground">Voltar</span>
            </button>
          )}
          <div className="flex items-center gap-1">
            <Link to="/notificacoes" className="relative p-2 rounded-full hover:bg-muted">
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unread > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white text-xs rounded-full flex items-center justify-center">{unread}</span>}
            </Link>
            {isLeader && <Link to="/lider" className={cn("p-2 rounded-full hover:bg-muted", location.pathname.startsWith("/lider") && "bg-white/10")}><Crown className="w-5 h-5 text-yellow-400" /></Link>}
            {isAdmin && <Link to="/admin" className={cn("p-2 rounded-full hover:bg-muted", location.pathname.startsWith("/admin") && "bg-white/10")}><Shield className="w-5 h-5 text-muted-foreground" /></Link>}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 pb-24">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            transformTemplate={({ x }) => (!x || x === "0px" || x === "0" || x === 0 ? "none" : `translateX(${x})`)}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-background/80 backdrop-blur-md border-t border-border" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="max-w-2xl mx-auto grid grid-cols-5">
          {navItems.map((item) => {
            const active = item.to === "/" ? location.pathname === "/" : location.pathname === item.to || location.pathname.startsWith(item.to + "/");
            const Icon = item.icon;
            const isBenefit = item.to === "/beneficios";
            const isAlert = item.to === "/alertas-proximidade";
            const badgeCount = isBenefit ? benefitBadge : isAlert ? alertBadge : 0;
            const showBadge = badgeCount > 0;
            const pulseClass = isBenefit ? "animate-benefit-pulse" : isAlert ? "animate-alert-pulse" : "";
            const handleTabClick = (e) => {
              if (active) {
                e.preventDefault();
                if (location.pathname !== item.to) navigate(item.to);
                else window.scrollTo({ top: 0 });
              } else {
                const saved = tabStacks.current[item.to];
                if (saved && saved !== item.to) { e.preventDefault(); navigate(saved); }
              }
            };
            return (
              <Link key={item.to} to={item.to} onClick={handleTabClick} className={cn("flex flex-col items-center gap-1 py-3 text-[11px] leading-tight transition-colors", active ? (isAlert ? "text-yellow-500 font-medium" : "text-red-500 font-medium") : "text-muted-foreground", showBadge && !active && (isAlert ? "text-yellow-400" : "text-red-300"))}>
                <div className="relative">
                  <Icon className={cn("w-5 h-5", showBadge && pulseClass)} />
                  {showBadge && <span className={cn("absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 text-white text-xs font-bold rounded-full flex items-center justify-center ring-2 ring-background", isAlert ? "bg-yellow-500 text-yellow-950" : "bg-red-600")}>{badgeCount > 9 ? "9+" : badgeCount}</span>}
                </div>
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {sosNotif && <SosAlarmOverlay notification={sosNotif} onDismiss={() => setSosNotif(null)} />}
      {alertNotif && <AlertAlarmOverlay notif={alertNotif} onDismiss={() => setAlertNotif(null)} />}
    </div>
  );
}
