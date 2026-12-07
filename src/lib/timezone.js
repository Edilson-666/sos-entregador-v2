// Horário padrão do SOS Entregador: America/Sao_Paulo (Brasília, UTC-3 fixo).
// Datas armazenadas em UTC continuam em UTC; toda apresentação e regra de
// negócio abaixo converte corretamente para o horário brasileiro.

export const TZ_BRASIL = "America/Sao_Paulo";

const dateFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ_BRASIL,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ_BRASIL,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const dayMonthFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ_BRASIL,
  day: "2-digit",
  month: "2-digit",
});

const monthYearFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ_BRASIL,
  month: "2-digit",
  year: "2-digit",
});

const ymdFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ_BRASIL,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Data e hora no horário de Brasília: "dd/mm/aaaa hh:mm"
export function formatDateTimeBR(value) {
  if (!value) return "—";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
}

// Somente data no horário de Brasília: "dd/mm/aaaa"
export function formatDateBR(value) {
  if (!value) return "—";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

// Dia e mês no horário de Brasília: "dd/mm" (rótulos de gráficos)
// (datas ausentes/inválidas retornam "" — o registro é apenas ignorado)
export function formatDayBR(value) {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : dayMonthFmt.format(d);
}

// Mês e ano no horário de Brasília: "mm/aa" (rótulos de gráficos)
export function formatMonthBR(value) {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime()) ? "" : monthYearFmt.format(d);
}

// "YYYY-MM-DD" (dia de calendário brasileiro, sem conversão de fuso)
export function formatDateOnlyBR(dateStr) {
  if (!dateStr) return "—";
  const [y, m, d] = String(dateStr).split("T")[0].split("-");
  return `${d}/${m}/${y}`;
}

// "YYYY-MM-DD" do dia atual no horário de Brasília
// (datas ausentes/inválidas retornam "" em vez de quebrar a tela)
export function brDateString(date = new Date()) {
  const d = new Date(date);
  return isNaN(d.getTime()) ? "" : ymdFmt.format(d);
}

// Timestamp (ms UTC) de 00:00 do dia brasileiro informado (ou de hoje).
// Data inválida cai para o dia atual, evitando NaN nos filtros de período.
export function brDayStart(date = new Date()) {
  const d = new Date(date);
  const s = isNaN(d.getTime()) ? ymdFmt.format(new Date()) : ymdFmt.format(d);
  return Date.parse(`${s}T00:00:00-03:00`);
}

// Timestamp (ms UTC) de 00:00 de N dias atrás no horário de Brasília
// (períodos "últimos 7/30 dias" começam na meia-noite brasileira)
export function brDaysAgoStart(days, date = new Date()) {
  return brDayStart(date) - days * 86400000;
}

// Início do dia brasileiro para uma data "YYYY-MM-DD" (ex.: benefícios)
export function brDateStart(dateStr) {
  return Date.parse(`${String(dateStr).split("T")[0]}T00:00:00-03:00`);
}

// Fim do dia brasileiro para uma data "YYYY-MM-DD" (23:59:59 de Brasília)
export function brDateEnd(dateStr) {
  return Date.parse(`${String(dateStr).split("T")[0]}T23:59:59-03:00`);
}