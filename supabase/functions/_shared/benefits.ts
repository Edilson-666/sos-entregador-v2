// @ts-nocheck — código portado do app original (JavaScript sem tipos).
// Benefícios para entregadores — utilitários server-side.
// Segmentação acontece aqui (backend), nunca expõe lista de usuários ao anunciante.

// Vigência interpretada no horário de Brasília (America/Sao_Paulo, UTC-3 fixo):
// início = 00:00 de Brasília da data de início; fim = 23:59:59 de Brasília da data de término.
export function brDateStart(dateStr) {
  return new Date(`${String(dateStr).split("T")[0]}T00:00:00-03:00`);
}

export function brDateEnd(dateStr) {
  return new Date(`${String(dateStr).split("T")[0]}T23:59:59-03:00`);
}

export function benefitStatus(b, now = new Date()) {
  if (b.paused) return "pausado";
  if (!b.start_date || !b.end_date) return "ativo";
  const start = brDateStart(b.start_date);
  const end = brDateEnd(b.end_date);
  if (now < start) return "agendado";
  if (now > end) return "encerrado";
  return "ativo";
}

export function isLive(b, now = new Date()) {
  return benefitStatus(b, now) === "ativo";
}

export function matchesUser(b, user) {
  if (!b || !user) return false;
  if (b.area_mode === "brasil") return true;
  if (b.area_mode === "estados") {
    const states = b.target_states || [];
    return states.length > 0 && states.includes(user.estado);
  }
  if (b.area_mode === "municipios") {
    const cities = b.target_cities || [];
    if (!cities.length) return false;
    const key = (user.estado || "") + "|" + (user.cidade || "");
    return cities.includes(key);
  }
  return false;
}

export async function getAllUsers(app) {
  return await app.asServiceRole.entities.User.list("-created_date", 1000);
}

export function eligibleUsersFor(benefit, users) {
  return users.filter((u) => !u.bloqueado && matchesUser(benefit, u));
}

export async function computeAudience(app, benefit) {
  const users = await getAllUsers(app);
  return eligibleUsersFor(benefit, users).length;
}

export async function getEligibleUserIds(app, benefit) {
  const users = await getAllUsers(app);
  return eligibleUsersFor(benefit, users).map((u) => u.id);
}