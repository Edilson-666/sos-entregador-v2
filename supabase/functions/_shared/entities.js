// Camada de dados do SOS Entregador sobre o Supabase.
//
// Oferece a mesma interface usada em todo o app:
//   entities.EmergencyAlert.list("-created_date", 50)
//   entities.EmergencyAlert.filter({ status: "ativo" }, "-created_date", 20)
//   entities.EmergencyAlert.get(id) / create(data) / update(id, data) / delete(id)
//   entities.EmergencyAlert.bulkCreate([...]) / bulkUpdate([...])
//   entities.EmergencyAlert.updateMany(query, { $set: {...} }) / deleteMany(query)
//   entities.EmergencyAlert.subscribe((event) => ...)   // tempo real
//
// Este arquivo é usado tanto pelo site (navegador) quanto pelas Edge Functions
// (Deno), por isso não importa nada: recebe o cliente Supabase pronto.
import { SCHEMA } from "./schema.js";

const READ_ONLY = new Set(["id", "created_date", "updated_date", "created_by", "created_by_id", "extra"]);
const EVENT = { INSERT: "create", UPDATE: "update", DELETE: "delete" };

export class DataError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
    this.response = { status, data: { error: message } };
  }
}

function fail(error, fallback = "Erro ao acessar os dados") {
  if (!error) return;
  const status = error.status || (error.code === "PGRST116" ? 404 : error.code === "42501" ? 403 : 400);
  throw new DataError(error.message || fallback, status, error);
}

function fromRow(row) {
  if (!row) return row;
  const { extra, ...rest } = row;
  return { ...(extra || {}), ...rest };
}

function makeEntity(supabase, name) {
  const def = SCHEMA[name];
  if (!def) throw new Error(`Entidade desconhecida: ${name}`);
  const { table } = def;
  const cols = new Set(def.columns);
  const isCol = (k) => cols.has(k);

  // Separa colunas conhecidas e campos extras (guardados em "extra").
  function split(data) {
    const row = {};
    const extra = {};
    for (const [k, v] of Object.entries(data || {})) {
      if (v === undefined || READ_ONLY.has(k)) continue;
      if (isCol(k)) row[k] = v;
      else extra[k] = v;
    }
    return { row, extra };
  }

  // ---------- filtros ----------
  const fmt = (v) => {
    if (v === null) return "null";
    if (typeof v === "object") return `"${JSON.stringify(v).replace(/"/g, '\\"')}"`;
    return `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  };
  const colRef = (k) => (isCol(k) ? k : `extra->>${k}`);

  // Converte uma condição em texto para o filtro "or" do PostgREST.
  function orPart(k, v) {
    if (k === "$or") return `or(${v.map(orGroup).join(",")})`;
    if (k === "$and") return `and(${v.map(orGroup).join(",")})`;
    const c = colRef(k);
    if (v === null) return `${c}.is.null`;
    if (typeof v !== "object" || Array.isArray(v)) return `${c}.eq.${fmt(v)}`;
    const parts = [];
    for (const [op, val] of Object.entries(v)) {
      switch (op) {
        case "$eq": parts.push(val === null ? `${c}.is.null` : `${c}.eq.${fmt(val)}`); break;
        case "$ne": parts.push(val === null ? `${c}.not.is.null` : `or(${c}.neq.${fmt(val)},${c}.is.null)`); break;
        case "$lt": parts.push(`${c}.lt.${fmt(val)}`); break;
        case "$lte": parts.push(`${c}.lte.${fmt(val)}`); break;
        case "$gt": parts.push(`${c}.gt.${fmt(val)}`); break;
        case "$gte": parts.push(`${c}.gte.${fmt(val)}`); break;
        case "$in": parts.push(`${c}.in.(${val.map(fmt).join(",")})`); break;
        case "$nin": parts.push(`${c}.not.in.(${val.map(fmt).join(",")})`); break;
        default: throw new Error(`Operador não suportado: ${op}`);
      }
    }
    return parts.length === 1 ? parts[0] : `and(${parts.join(",")})`;
  }
  function orGroup(obj) {
    const parts = Object.entries(obj).map(([k, v]) => orPart(k, v));
    return parts.length === 1 ? parts[0] : `and(${parts.join(",")})`;
  }

  function applyFilter(qb, query) {
    for (const [k, v] of Object.entries(query || {})) {
      if (v === undefined) continue;
      if (k === "$or") { qb = qb.or(v.map(orGroup).join(",")); continue; }
      if (k === "$and") { for (const sub of v) qb = applyFilter(qb, sub); continue; }
      const c = colRef(k);
      if (v === null) { qb = qb.is(c, null); continue; }
      if (typeof v !== "object" || Array.isArray(v)) {
        qb = Array.isArray(v) || (typeof v === "object") ? qb.contains(c, v) : qb.eq(c, v);
        continue;
      }
      for (const [op, val] of Object.entries(v)) {
        switch (op) {
          case "$eq": qb = val === null ? qb.is(c, null) : qb.eq(c, val); break;
          case "$ne": qb = val === null ? qb.not(c, "is", null) : qb.or(`${c}.neq.${fmt(val)},${c}.is.null`); break;
          case "$lt": qb = qb.lt(c, val); break;
          case "$lte": qb = qb.lte(c, val); break;
          case "$gt": qb = qb.gt(c, val); break;
          case "$gte": qb = qb.gte(c, val); break;
          case "$in": qb = val.length ? qb.in(c, val) : qb.in("id", ["00000000-0000-0000-0000-000000000000"]); break;
          case "$nin": if (val.length) qb = qb.not(c, "in", `(${val.map(fmt).join(",")})`); break;
          default: throw new Error(`Operador não suportado: ${op}`);
        }
      }
    }
    return qb;
  }

  function applySort(qb, sort) {
    if (!sort) return qb;
    for (const s of String(sort).split(",")) {
      const desc = s.startsWith("-");
      const k = s.replace(/^[-+]/, "");
      if (!isCol(k)) continue;
      qb = qb.order(k, { ascending: !desc, nullsFirst: false });
    }
    return qb;
  }

  async function runSelect(query, sort, limit, skip) {
    let qb = supabase.from(table).select("*");
    qb = applyFilter(qb, query);
    qb = applySort(qb, sort);
    const from = Number(skip) || 0;
    if (limit) qb = qb.range(from, from + Number(limit) - 1);
    else if (from) qb = qb.range(from, from + 999);
    const { data, error } = await qb;
    fail(error);
    return (data || []).map(fromRow);
  }

  async function getRaw(id) {
    const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    fail(error);
    if (!data) throw new DataError(`${name} não encontrado`, 404);
    return data;
  }

  async function update(id, data) {
    const { row, extra } = split(data);
    if (Object.keys(extra).length) {
      const current = await getRaw(id);
      row.extra = { ...(current.extra || {}), ...extra };
    }
    if (!Object.keys(row).length) return fromRow(await getRaw(id));
    const { data: out, error } = await supabase.from(table).update(row).eq("id", id).select("*").maybeSingle();
    fail(error);
    if (!out) throw new DataError(`Sem permissão para alterar ${name}`, 403);
    return fromRow(out);
  }

  async function create(data) {
    const { row, extra } = split(data);
    if (data?.id) row.id = data.id;
    if (Object.keys(extra).length) row.extra = extra;
    const { data: out, error } = await supabase.from(table).insert(row).select("*").single();
    fail(error);
    return fromRow(out);
  }

  return {
    list: (sort, limit, skip) => runSelect({}, sort, limit, skip),
    filter: (query, sort, limit, skip) => runSelect(query, sort, limit, skip),
    get: async (id) => fromRow(await getRaw(id)),
    create,
    update,
    async bulkCreate(items) {
      if (!items?.length) return [];
      const rows = items.map((d) => {
        const { row, extra } = split(d);
        if (Object.keys(extra).length) row.extra = extra;
        return row;
      });
      const { data, error } = await supabase.from(table).insert(rows).select("*");
      fail(error);
      return (data || []).map(fromRow);
    },
    async bulkUpdate(items) {
      return Promise.all((items || []).map(({ id, ...rest }) => update(id, rest)));
    },
    async updateMany(query, changes) {
      const set = changes?.$set || changes || {};
      const { row, extra } = split(set);
      if (Object.keys(extra).length) {
        const rows = await runSelect(query);
        return Promise.all(rows.map((r) => update(r.id, set)));
      }
      let qb = supabase.from(table).update(row);
      qb = applyFilter(qb, query);
      const { data, error } = await qb.select("id");
      fail(error);
      return { updated: data?.length || 0 };
    },
    async delete(id) {
      const { error } = await supabase.from(table).delete().eq("id", id);
      fail(error);
      return { id };
    },
    async deleteMany(query) {
      if (!query || !Object.keys(query).length) throw new Error("deleteMany exige um filtro");
      let qb = supabase.from(table).delete();
      qb = applyFilter(qb, query);
      const { data, error } = await qb.select("id");
      fail(error);
      return { deleted: data?.length || 0 };
    },
    subscribe(callback) {
      const channel = supabase
        .channel(`rt-${table}-${Math.random().toString(36).slice(2)}`)
        .on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
          const row = payload.eventType === "DELETE" ? payload.old : payload.new;
          const data = fromRow(row);
          try {
            callback({ type: EVENT[payload.eventType], id: data?.id, data });
          } catch (e) {
            console.error(e);
          }
        })
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    },
  };
}

export function createEntities(supabase) {
  const cache = {};
  return new Proxy({}, {
    get(_, name) {
      if (typeof name !== "string") return undefined;
      if (!cache[name]) cache[name] = makeEntity(supabase, name);
      return cache[name];
    },
  });
}

export { fromRow };
