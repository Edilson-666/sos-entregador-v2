// Traduz as mensagens de erro do login do Supabase (vêm em inglês).
const RULES = [
  [/invalid login credentials/i, "E-mail ou senha incorretos."],
  [/email not confirmed/i, "E-mail ainda não confirmado."],
  [/user already registered|already been registered/i, "Já existe uma conta com este e-mail. Tente entrar ou use \"Esqueci minha senha\"."],
  [/password should be at least (\d+)/i, (m) => `A senha precisa ter pelo menos ${m[1]} caracteres.`],
  [/password.*(weak|pwned|leaked)/i, "Senha fraca. Use uma senha mais difícil de adivinhar."],
  [/unable to validate email|invalid email|email address .* is invalid/i, "E-mail inválido. Confira o endereço."],
  [/rate limit|too many requests|for security purposes/i, "Muitas tentativas. Espere alguns minutos e tente de novo."],
  [/signups? not allowed|signup is disabled/i, "Cadastro fechado no momento."],
  [/token has expired|otp.*(expired|invalid)|invalid.*(token|otp)/i, "Código inválido ou vencido. Peça um novo."],
  [/failed to fetch|network|load failed/i, "Sem conexão com a internet. Verifique e tente de novo."],
  [/new password should be different/i, "A senha nova precisa ser diferente da antiga."],
];

export function translateAuthError(err, fallback) {
  const msg = typeof err === "string" ? err : err?.message || "";
  for (const [re, out] of RULES) {
    const m = msg.match(re);
    if (m) return typeof out === "function" ? out(m) : out;
  }
  return msg || fallback;
}
