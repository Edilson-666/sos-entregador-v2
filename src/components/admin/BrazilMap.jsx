import React, { useEffect, useState, useMemo } from "react";
import { MapContainer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { ESTADOS_LIST, estadoNome } from "@/components/StatePicker";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

const GEOJSON_URL = "https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/brazil-states.geojson";

function norm(s) {
  return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
const NOME_TO_UF = {};
ESTADOS_LIST.forEach(([uf, nome]) => { NOME_TO_UF[norm(nome)] = uf; });

function ufOf(feature) {
  const p = feature.properties || {};
  const name = p.name || p.NOME || p.NM_ESTADO || p.sigla || "";
  const n = norm(name);
  if (NOME_TO_UF[n]) return NOME_TO_UF[n];
  // tenta sigla direta
  const up = (name || "").toUpperCase().trim();
  if (ESTADOS_LIST.find(([uf]) => uf === up)) return up;
  return null;
}

export default function BrazilMap({ users, alerts, regionalAlerts, leaders }) {
  const [geo, setGeo] = useState(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch(GEOJSON_URL)
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setGeo(d); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  const userEstado = useMemo(() => { const m = {}; users.forEach((u) => { m[u.id] = u.estado; }); return m; }, [users]);

  const data = useMemo(() => ESTADOS_LIST.map(([uf]) => {
    const inState = users.filter((u) => u.estado === uf);
    return {
      uf, nome: estadoNome(uf),
      total: inState.length,
      verificados: inState.filter((u) => u.status_verificacao === "verificado").length,
      pendentes: inState.filter((u) => u.status_verificacao === "pendente" || u.status_verificacao === "em_analise").length,
      sos: alerts.filter((a) => userEstado[a.user_id] === uf).length,
      regAlerts: regionalAlerts.filter((a) => a.estado === uf).length,
      leaders: leaders.filter((l) => l.lider_todos_estados || (Array.isArray(l.lider_estados) && l.lider_estados.includes(uf)) || l.lider_estado === uf).length,
    };
  }).sort((a, b) => b.total - a.total), [users, alerts, regionalAlerts, leaders, userEstado]);

  const counts = {};
  data.forEach((d) => { counts[d.uf] = d.total; });
  const maxCount = Math.max(1, ...data.map((d) => d.total));

  const colorFor = (uf) => {
    const c = counts[uf] || 0;
    if (!c) return "#1e293b";
    const t = Math.min(1, Math.log(c + 1) / Math.log(maxCount + 1));
    return `hsl(0, 78%, ${56 - t * 34}%)`;
  };

  const styleFn = (feature) => {
    const uf = ufOf(feature);
    return { fillColor: colorFor(uf), color: "#0f172a", weight: 1, fillOpacity: uf ? 0.9 : 0.25 };
  };
  const onEach = (feature, layer) => {
    const uf = ufOf(feature);
    const nome = uf ? estadoNome(uf) : (feature.properties?.name || "—");
    const total = uf ? counts[uf] : 0;
    layer.bindTooltip(`${nome}: ${total} usuários`, { sticky: true });
    layer.on("click", () => { if (uf) setSelected(uf); });
    if (uf) layer.setStyle({ color: "#334155" });
  };

  const sel = selected ? data.find((d) => d.uf === selected) : null;

  const Detail = () => (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="font-bold">{sel.nome} ({sel.uf})</p>
        <button onClick={() => setSelected(null)} className="text-xs text-muted-foreground">fechar</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <Info label="Usuários" value={sel.total} />
        <Info label="Verificados" value={sel.verificados} color="text-green-400" />
        <Info label="Pendentes" value={sel.pendentes} color="text-yellow-400" />
        <Info label="SOS" value={sel.sos} color="text-red-400" />
        <Info label="Alertas enviados" value={sel.regAlerts} color="text-blue-400" />
        <Info label="Líderes autorizados" value={sel.leaders} color="text-yellow-400" />
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="font-medium text-sm flex items-center gap-2"><MapPin className="w-4 h-4 text-red-500" /> Mapa do Brasil — usuários por estado</p>

      {!failed && geo ? (
        <>
          <div className="rounded-2xl border border-border overflow-hidden">
            <div className="h-80" style={{ background: "#0b1220" }}>
              <MapContainer center={[-14.2, -51.9]} zoom={4} scrollWheelZoom={false} style={{ height: "100%", width: "100%", background: "#0b1220" }}>
                <GeoJSON key={maxCount + "-" + users.length} data={geo} style={styleFn} onEachFeature={onEach} />
              </MapContainer>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Menos</span>
            <span className="h-2.5 flex-1 rounded-full" style={{ background: "linear-gradient(to right, #1e293b, #fca5a5, #b91c1c)" }} />
            <span>Mais</span>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {data.map((d) => (
            <button key={d.uf} onClick={() => setSelected(d.uf)} className={cn("rounded-xl border p-2.5 text-center", selected === d.uf ? "border-red-500 bg-red-500/15" : d.total > 0 ? "border-border bg-card" : "border-border/60 bg-card/40 opacity-50")}>
              <p className="text-sm font-bold">{d.uf}</p>
              <p className="text-lg font-black">{d.total}</p>
              <p className="text-xs text-muted-foreground">usuários</p>
            </button>
          ))}
        </div>
      )}

      {sel && <Detail />}
    </div>
  );
}

function Info({ label, value, color = "text-foreground" }) {
  return (
    <div className="rounded-xl bg-muted/40 p-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-lg font-bold", color)}>{value.toLocaleString("pt-BR")}</p>
    </div>
  );
}