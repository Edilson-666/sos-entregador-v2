import React, { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const ESTADOS_LIST = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"],
  ["CE", "Ceará"], ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"],
  ["MA", "Maranhão"], ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"],
  ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"], ["PE", "Pernambuco"], ["PI", "Piauí"],
  ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"], ["RS", "Rio Grande do Sul"],
  ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
];

export function estadoNome(uf) {
  const e = ESTADOS_LIST.find((x) => x[0] === uf);
  return e ? e[1] : uf;
}

export default function StatePicker({ selected = [], allowAll = true, allEnabled = false, onSave, onClose, title = "Estados autorizados" }) {
  const [sel, setSel] = useState([...selected]);
  const [all, setAll] = useState(allEnabled);

  const toggle = (uf) => {
    setSel((s) => (s.includes(uf) ? s.filter((x) => x !== uf) : [...s, uf]));
  };

  const save = () => {
    if (onSave) onSave(sel, all);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-4">
      <div className="bg-card rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5 border border-border">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">{title}</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        {allowAll && (
          <label className="flex items-center gap-3 p-3 rounded-2xl bg-red-500/10 border border-red-500/30 mb-3">
            <input type="checkbox" checked={all} onChange={(e) => { setAll(e.target.checked); if (!e.target.checked) setSel([]); }} className="w-5 h-5 accent-red-600" />
            <div>
              <p className="text-sm font-medium">Acesso a todos os estados</p>
              <p className="text-xs text-muted-foreground">O líder poderá atuar em todo o Brasil.</p>
            </div>
          </label>
        )}

        {!all && (
          <div className="grid grid-cols-1 gap-1.5">
            {ESTADOS_LIST.map(([uf, nome]) => (
              <label key={uf} className={cn("flex items-center gap-3 p-3 rounded-xl border cursor-pointer", sel.includes(uf) ? "border-red-500 bg-red-500/10" : "border-border")}>
                <input type="checkbox" checked={sel.includes(uf)} onChange={() => toggle(uf)} className="w-5 h-5 accent-red-600" />
                <span className="text-sm">{nome} <span className="text-muted-foreground">({uf})</span></span>
              </label>
            ))}
          </div>
        )}

        <button onClick={save} className="w-full h-12 mt-4 rounded-2xl bg-red-600 text-white font-bold">Salvar</button>
      </div>
    </div>
  );
}