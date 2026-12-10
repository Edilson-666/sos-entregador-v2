import React from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";

const BG_URL = `${import.meta.env.BASE_URL}images/motoboy-mapa.jpg`;

export default function Welcome() {
  return (
    <div className="relative min-h-screen bg-red-950 flex flex-col items-center justify-center px-6 text-white overflow-hidden" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* Foto: motoboy com o mapa de pinos de ajuda */}
      <img src={BG_URL} alt="" className="absolute inset-0 w-full h-full object-cover object-[72%_center]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-red-950/60 to-black/90" />
      <div className="relative max-w-md w-full text-center">
        <div className="w-24 h-24 mx-auto rounded-full bg-white/15 backdrop-blur flex items-center justify-center mb-6 border-4 border-white/20">
          <span className="text-3xl font-black tracking-tight">SOS</span>
        </div>
        <h1 className="text-3xl font-bold mb-2">SOS Entregador</h1>
        <p className="text-lg text-white/90 mb-2">Entregadores protegendo entregadores.</p>
        <div className="flex items-center justify-center gap-2 text-sm text-white/70 mb-10">
          <Shield className="w-4 h-4" />
          <span>Segurança e apoio entre colegas</span>
        </div>

        <div className="space-y-3">
          <Link
            to="/login"
            className="block w-full h-14 rounded-2xl bg-white text-red-700 font-bold text-lg flex items-center justify-center hover:bg-white/90 transition"
          >
            Entrar
          </Link>
          <Link
            to="/register"
            className="block w-full h-14 rounded-2xl border-2 border-white/40 font-bold text-lg flex items-center justify-center hover:bg-white/10 transition"
          >
            Criar conta
          </Link>
        </div>

        <p className="text-xs text-white/60 mt-10 max-w-xs mx-auto">
          Este app é uma ferramenta de apoio entre entregadores e não substitui a Polícia (190), SAMU (192) ou Bombeiros (193).
        </p>
      </div>
    </div>
  );
}