// Gera o SQL do banco (Supabase/Postgres) e o mapa de colunas usado pelo
// cliente de dados a partir de scripts/entities.json.
//
//   node scripts/generate-schema.mjs             → atualiza só o mapa de colunas
//   node scripts/generate-schema.mjs --init-sql  → também reescreve a migração inicial
//
// Saídas:
//   supabase/functions/_shared/schema.js
//   supabase/migrations/20261207000000_init.sql (apenas com --init-sql)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entities = JSON.parse(fs.readFileSync(path.join(root, "scripts/entities.json"), "utf8"));

const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
const tableOf = (name) => (name === "User" ? "users" : snake(name));
const SYSTEM_COLS = ["id", "created_date", "updated_date", "created_by", "created_by_id", "extra"];
const USER_SYSTEM_COLS = ["id", "email", "full_name", "role", "created_date", "updated_date", "extra"];

function sqlType(p) {
  switch (p.type) {
    case "number": return "double precision";
    case "integer": return "integer";
    case "boolean": return "boolean";
    case "array":
    case "object": return "jsonb";
    default: return "text";
  }
}

function sqlDefault(p) {
  if (p.default === undefined) return "";
  const v = p.default;
  if (p.type === "array" || p.type === "object") return ` default '${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  if (typeof v === "string") return ` default '${v.replace(/'/g, "''")}'`;
  if (v === null) return "";
  return ` default ${v}`;
}

const q = (s) => `"${s}"`;

// ---- Tradução das regras de acesso (RLS) ----
function cond(rule) {
  if (!rule) return null;
  if (rule.$or) return "(" + rule.$or.map(cond).join(" or ") + ")";
  const parts = [];
  for (const [k, v] of Object.entries(rule)) {
    if (k === "user_condition") {
      if (v.role === "admin") parts.push("public.is_admin()");
      else throw new Error("user_condition não suportado: " + JSON.stringify(v));
    } else if (k.startsWith("data.")) {
      const col = q(k.slice(5));
      if (v === "{{user.id}}") parts.push(`${col} = auth.uid()::text`);
      else if (v && typeof v === "object" && "$ne" in v) parts.push(`${col} is distinct from ${JSON.stringify(v.$ne)}`);
      else parts.push(`${col} = ${typeof v === "string" ? `'${v}'` : v}`);
    } else throw new Error("regra não suportada: " + k);
  }
  return parts.length > 1 ? "(" + parts.join(" and ") + ")" : parts[0];
}

let sql = `-- Gerado por scripts/generate-schema.mjs — não edite à mão.
-- Banco do SOS Entregador (Supabase / Postgres).

create extension if not exists pgcrypto;

-- ===================== Funções utilitárias =====================
create or replace function public.touch_updated_date() returns trigger
language plpgsql as $$
begin
  new.updated_date := now();
  return new;
end $$;

create or replace function public.set_created_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_by_id is null then new.created_by_id := auth.uid(); end if;
  if new.created_by is null and auth.uid() is not null then
    select email into new.created_by from public.users where id = auth.uid();
  end if;
  return new;
end $$;

`;

// ---- Usuários (perfil ligado ao auth.users) ----
const user = entities.User;
const userCols = Object.entries(user.properties)
  .filter(([k]) => !USER_SYSTEM_COLS.includes(k))
  .map(([k, p]) => `  ${q(k)} ${sqlType(p)}${sqlDefault(p)}`);
sql += `-- ===================== Usuários =====================
create table if not exists public.users (
  "id" uuid primary key references auth.users(id) on delete cascade,
  "email" text unique,
  "full_name" text,
  "role" text not null default 'user',
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "extra" jsonb not null default '{}'::jsonb,
${userCols.join(",\n")}
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;

-- Cria o perfil automaticamente quando alguém se cadastra.
create or replace function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, full_name, nome_completo)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Usuário comum não pode alterar campos administrativos do próprio perfil.
create or replace function public.protect_user_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  new.id := old.id;
  new.email := old.email;
  new.role := old.role;
  new.bloqueado := old.bloqueado;
  new.suspenso := old.suspenso;
  new.status_verificacao := old.status_verificacao;
  new.motivo_reprovacao := old.motivo_reprovacao;
  new.lider_estado := old.lider_estado;
  new.lider_estados := old.lider_estados;
  new.lider_todos_estados := old.lider_todos_estados;
  new.lider_ativo := old.lider_ativo;
  new.reputacao := old.reputacao;
  return new;
end $$;

drop trigger if exists users_protect on public.users;
create trigger users_protect before update on public.users
  for each row execute function public.protect_user_fields();
drop trigger if exists users_touch on public.users;
create trigger users_touch before update on public.users
  for each row execute function public.touch_updated_date();

alter table public.users enable row level security;
drop policy if exists users_select on public.users;
create policy users_select on public.users for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists users_update on public.users;
create policy users_update on public.users for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
drop policy if exists users_delete on public.users;
create policy users_delete on public.users for delete to authenticated
  using (public.is_admin());

`;

// ---- Demais entidades ----
const schemaMap = { User: { table: "users", columns: ["id", "email", "full_name", "role", "created_date", "updated_date", ...Object.keys(user.properties).filter((k) => !USER_SYSTEM_COLS.includes(k))] } };

for (const [name, def] of Object.entries(entities)) {
  if (name === "User") continue;
  const t = tableOf(name);
  const cols = Object.entries(def.properties).filter(([k]) => !SYSTEM_COLS.includes(k));
  schemaMap[name] = { table: t, columns: [...SYSTEM_COLS.filter((c) => c !== "extra"), ...cols.map(([k]) => k)] };
  sql += `-- ===================== ${name} =====================
create table if not exists public.${t} (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb${cols.length ? ",\n" : ""}${cols.map(([k, p]) => `  ${q(k)} ${sqlType(p)}${sqlDefault(p)}`).join(",\n")}
);
create index if not exists ${t}_created_date_idx on public.${t} (created_date desc);
${cols.some(([k]) => k === "user_id") ? `create index if not exists ${t}_user_id_idx on public.${t} (user_id);\n` : ""}drop trigger if exists ${t}_touch on public.${t};
create trigger ${t}_touch before update on public.${t} for each row execute function public.touch_updated_date();
drop trigger if exists ${t}_created_by on public.${t};
create trigger ${t}_created_by before insert on public.${t} for each row execute function public.set_created_by();
alter table public.${t} enable row level security;
`;
  const rls = def.rls;
  for (const op of ["select", "insert", "update", "delete"]) {
    const key = { select: "read", insert: "create", update: "update", delete: "delete" }[op];
    // Sem regra definida = qualquer usuário logado (mesmo comportamento do app original).
    const c = rls ? cond(rls[key]) || "false" : "true";
    const clause = op === "insert" ? `with check (${c})` : op === "update" ? `using (${c}) with check (${c})` : `using (${c})`;
    sql += `drop policy if exists ${t}_${op} on public.${t};
create policy ${t}_${op} on public.${t} for ${op} to authenticated ${clause};
`;
  }
  sql += "\n";
}

// ---- Tempo real ----
sql += `-- ===================== Tempo real =====================
do $$
declare t text;
begin
  foreach t in array array[${Object.values(schemaMap).map((s) => `'${s.table}'`).join(", ")}] loop
    execute format('alter table public.%I replica identity full', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ===================== Arquivos (fotos, documentos, áudios) =====================
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do nothing;

drop policy if exists uploads_insert on storage.objects;
create policy uploads_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists uploads_read on storage.objects;
create policy uploads_read on storage.objects for select
  using (bucket_id = 'uploads');
`;

if (process.argv.includes("--init-sql")) {
  fs.writeFileSync(path.join(root, "supabase/migrations/20261207000000_init.sql"), sql);
}
fs.writeFileSync(
  path.join(root, "supabase/functions/_shared/schema.js"),
  `// Gerado por scripts/generate-schema.mjs — não edite à mão.\nexport const SCHEMA = ${JSON.stringify(schemaMap, null, 2)};\n`,
);
console.log("OK:", Object.keys(schemaMap).length, "entidades");
