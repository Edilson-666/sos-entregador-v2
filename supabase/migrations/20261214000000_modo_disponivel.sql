-- "Modo Disponível": cada celular com o modo ligado recebe um código próprio
-- para mandar a localização (função locationUpdate), sem depender do login
-- do app, que expira. Guardamos só o "hash" do código, nunca o código.
-- Só o servidor (service_role) mexe nesta tabela: RLS ligado e nenhuma regra
-- para os usuários.
create table if not exists public.location_token (
  "id" uuid primary key default gen_random_uuid(),
  "user_id" uuid not null references public.users(id) on delete cascade,
  "token_hash" text not null unique,
  "created_date" timestamptz not null default now(),
  "last_used" timestamptz
);
create index if not exists location_token_user_id_idx on public.location_token (user_id);
alter table public.location_token enable row level security;
revoke all on public.location_token from anon, authenticated;
grant all on public.location_token to service_role;
