import React, { useState } from "react";
import { translateAuthError } from "@/lib/authErrors";
import { isValidCpf, ageFromBirthDate } from "@/lib/validation";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { appUrl } from "@/lib/basePath";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Mail, Lock, Loader2 } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import { toast } from "@/components/ui/use-toast";
import { safeReturnTo } from "@/lib/authReturnTo";
import { Capacitor } from "@capacitor/core";
import { fetchCep } from "@/lib/cep";
import SheetSelect from "@/components/SheetSelect";

const PLATFORMS = ["iFood", "Uber", "Rappi", "99", "Loggi", "Outra"];
const ESTADOS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profile, setProfile] = useState({
    nome_completo: "",
    nome_preferido: "",
    cpf: "",
    data_nascimento: "",
    telefone: "",
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
    plataforma: "iFood",
  });
  const [cepLoading, setCepLoading] = useState(false);
  const [enderecoConfirmado, setEnderecoConfirmado] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const onCep = async (val) => {
    setProfile((p) => ({ ...p, cep: val }));
    const clean = (val || "").replace(/\D/g, "");
    if (clean.length !== 8) return;
    setCepLoading(true);
    const info = await fetchCep(val);
    setCepLoading(false);
    if (info) {
      setProfile((p) => ({ ...p, rua: info.rua || p.rua, bairro: info.bairro || p.bairro, cidade: info.cidade || p.cidade, estado: info.estado || p.estado }));
      setEnderecoConfirmado(false);
    }
  };

  // Salva os dados do entregador; a verificação começa como "pendente".
  const saveProfile = () =>
    api.auth.updateMe({
      nome_completo: profile.nome_completo,
      nome_preferido: profile.nome_preferido || profile.nome_completo.split(" ")[0],
      cpf: profile.cpf,
      data_nascimento: profile.data_nascimento,
      telefone: profile.telefone,
      cep: profile.cep,
      rua: profile.rua,
      numero: profile.numero,
      complemento: profile.complemento,
      bairro: profile.bairro,
      cidade: profile.cidade,
      estado: profile.estado,
      plataforma: profile.plataforma,
      status_verificacao: "pendente",
      disponibilidade: false,
      receber_alertas: true,
      receber_alertas_regionais: true,
      localizacao_compartilhada: "emergencia",
      vezes_ajudou: 0,
      reputacao: 5,
      bloqueado: false,
      suspenso: false,
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    if (!profile.nome_completo || !profile.cpf || !profile.telefone || !profile.cidade || !profile.cep || !profile.numero) {
      setError("Preencha todos os campos obrigatórios (incluindo CEP e número).");
      return;
    }
    if (!isValidCpf(profile.cpf)) {
      setError("CPF inválido. Confira os números.");
      return;
    }
    const idade = ageFromBirthDate(profile.data_nascimento);
    if (idade == null) {
      setError("Informe sua data de nascimento.");
      return;
    }
    if (idade < 18) {
      setError("O SOS Entregador é só para maiores de 18 anos.");
      return;
    }
    if (!enderecoConfirmado) {
      setError("Confirme o seu endereço antes de finalizar o cadastro.");
      return;
    }
    setLoading(true);
    try {
      const data = await api.auth.register({ email: email.trim(), password });
      if (data?.session) {
        // Sem confirmação de e-mail: já entra, salva o perfil e vai enviar os
        // documentos. Quem libera o uso do app é o administrador.
        await saveProfile();
        window.location.href = appUrl("/verificacao");
        return;
      }
      // Se a confirmação de e-mail estiver ligada no Supabase, pede o código.
      setShowOtp(true);
    } catch (err) {
      setError(translateAuthError(err, "Falha no cadastro."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await api.auth.verifyOtp({ email: email.trim(), otpCode });
      if (result?.access_token) {
        api.auth.setToken(result.access_token);
      }
      await saveProfile();
      window.location.href = appUrl("/verificacao");
    } catch (err) {
      setError(translateAuthError(err, "Código inválido."));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await api.auth.resendOtp(email);
      toast({ title: "Código enviado", description: "Verifique seu e-mail." });
    } catch (err) {
      setError(translateAuthError(err, "Erro ao reenviar."));
    }
  };

  const handleGoogle = () => {
    api.auth.loginWithProvider("google", safeReturnTo());
  };

  if (showOtp) {
    return (
      <AuthLayout icon={Mail} title="Verifique seu e-mail" subtitle={`Enviamos um código para ${email}`}>
        {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
              <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button className="w-full h-12 font-medium" onClick={handleVerify} disabled={loading || otpCode.length < 6}>
          {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Verificando...</>) : ("Verificar")}
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-4">
          Não recebeu?{" "}
          <button onClick={handleResend} className="text-primary font-medium hover:underline">Reenviar</button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon={UserPlus}
      title="Criar conta"
      subtitle="Cadastre-se como entregador"
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">Entrar</Link>
        </>
      }
    >
      {/* No aplicativo o login com Google não funciona (bloqueado em WebView). */}
      {!Capacitor.isNativePlatform() && (
        <>
          <Button variant="outline" className="w-full h-12 text-sm font-medium mb-6" onClick={handleGoogle}>
            <GoogleIcon className="w-5 h-5 mr-2" /> Continuar com Google
          </Button>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-3 text-muted-foreground">ou</span></div>
          </div>
        </>
      )}

      {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Nome completo *</Label>
          <Input value={profile.nome_completo} onChange={(e) => setProfile({ ...profile, nome_completo: e.target.value })} className="h-12" required />
        </div>
        <div className="space-y-2">
          <Label>Como prefere ser chamado</Label>
          <Input value={profile.nome_preferido} onChange={(e) => setProfile({ ...profile, nome_preferido: e.target.value })} placeholder="Apelido" className="h-12" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>CPF *</Label>
            <Input value={profile.cpf} onChange={(e) => setProfile({ ...profile, cpf: e.target.value })} placeholder="000.000.000-00" className="h-12" required />
          </div>
          <div className="space-y-2">
            <Label>Data de nascimento *</Label>
            <Input type="date" value={profile.data_nascimento} onChange={(e) => setProfile({ ...profile, data_nascimento: e.target.value })} className="h-12" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Telefone *</Label>
          <Input value={profile.telefone} onChange={(e) => setProfile({ ...profile, telefone: e.target.value })} placeholder="(00) 00000-0000" className="h-12" required />
        </div>
        <div className="space-y-2">
          <Label>CEP *</Label>
          <div className="relative">
            <Input value={profile.cep} onChange={(e) => onCep(e.target.value)} placeholder="00000-000" className="h-12" required />
            {cepLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
        <div className="space-y-2">
          <Label>Rua</Label>
          <Input value={profile.rua} onChange={(e) => setProfile({ ...profile, rua: e.target.value })} className="h-12" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Número *</Label>
            <Input value={profile.numero} onChange={(e) => setProfile({ ...profile, numero: e.target.value })} className="h-12" required />
          </div>
          <div className="space-y-2">
            <Label>Complemento</Label>
            <Input value={profile.complemento} onChange={(e) => setProfile({ ...profile, complemento: e.target.value })} className="h-12" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Bairro</Label>
          <Input value={profile.bairro} onChange={(e) => setProfile({ ...profile, bairro: e.target.value })} className="h-12" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-2">
            <Label>Cidade *</Label>
            <Input value={profile.cidade} onChange={(e) => setProfile({ ...profile, cidade: e.target.value })} className="h-12" required />
          </div>
          <div className="space-y-2">
            <Label>Estado</Label>
            <SheetSelect
              value={profile.estado}
              onChange={(v) => setProfile({ ...profile, estado: v })}
              options={[{ value: "", label: "--" }, ...ESTADOS.map((uf) => ({ value: uf, label: uf }))]}
              title="Estado"
            />
          </div>
        </div>
        {profile.rua && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={enderecoConfirmado} onChange={(e) => setEnderecoConfirmado(e.target.checked)} className="w-4 h-4" />
            Confirmo que o endereço acima está correto.
          </label>
        )}
        <div className="space-y-2">
          <Label>Plataforma de delivery</Label>
          <SheetSelect
            value={profile.plataforma}
            onChange={(v) => setProfile({ ...profile, plataforma: v })}
            options={PLATFORMS}
            title="Plataforma de delivery"
          />
        </div>
        <div className="space-y-2">
          <Label>E-mail *</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="pl-10 h-12" required />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Senha *</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-10 h-12" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirmar *</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className="pl-10 h-12" required />
            </div>
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Criando conta...</>) : ("Criar conta")}
        </Button>
        <p className="text-xs text-muted-foreground text-center">
          Após o cadastro, você fará a verificação de identidade.
        </p>
      </form>
    </AuthLayout>
  );
}