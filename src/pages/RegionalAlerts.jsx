import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import AlertCard from "@/components/AlertCard";
import { Megaphone } from "lucide-react";

export default function RegionalAlerts() {
  const [me, setMe] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    api.auth.me().then(async (u) => {
      setMe(u);
      const list = await api.entities.RegionalAlert.filter({ estado: u.estado }, "-created_date", 100);
      setAlerts(list);
    });
  }, []);

  if (!me) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-muted border-t-red-500 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Megaphone className="w-5 h-5 text-blue-500" /> Alertas da minha região</h1>
      <p className="text-xs text-muted-foreground -mt-2">{me.estado} • comunicados, reuniões e eventos dos líderes</p>
      <div className="space-y-3">
        {alerts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Megaphone className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Nenhum alerta regional ainda.</p>
          </div>
        )}
        {alerts.map((a) => <AlertCard key={a.id} alert={a} />)}
      </div>
    </div>
  );
}