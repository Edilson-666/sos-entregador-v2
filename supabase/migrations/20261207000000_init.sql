-- Gerado por scripts/generate-schema.mjs — não edite à mão.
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

-- ===================== Usuários =====================
create table if not exists public.users (
  "id" uuid primary key references auth.users(id) on delete cascade,
  "email" text unique,
  "full_name" text,
  "role" text not null default 'user',
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "extra" jsonb not null default '{}'::jsonb,
  "nome_completo" text,
  "nome_preferido" text,
  "cpf" text,
  "data_nascimento" text,
  "telefone" text,
  "cep" text,
  "rua" text,
  "numero" text,
  "complemento" text,
  "bairro" text,
  "cidade" text,
  "estado" text,
  "plataforma" text,
  "foto" text,
  "status_verificacao" text default 'pendente',
  "motivo_reprovacao" text,
  "disponibilidade" boolean default false,
  "receber_alertas" boolean default true,
  "receber_alertas_regionais" boolean default true,
  "localizacao_compartilhada" text default 'emergencia',
  "latitude" double precision,
  "longitude" double precision,
  "localizacao_atualizada" text,
  "vezes_ajudou" double precision default 0,
  "reputacao" double precision default 5,
  "bloqueado" boolean default false,
  "suspenso" boolean default false,
  "lider_estado" text,
  "lider_estados" jsonb,
  "lider_todos_estados" boolean default false,
  "lider_ativo" boolean default false,
  "tema" text default 'escuro',
  "receber_alertas_proximidade" boolean default true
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

-- ===================== AdminLog =====================
create table if not exists public.admin_log (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "admin_id" text,
  "admin_name" text,
  "action" text,
  "target_type" text,
  "target_id" text
);
create index if not exists admin_log_created_date_idx on public.admin_log (created_date desc);
drop trigger if exists admin_log_touch on public.admin_log;
create trigger admin_log_touch before update on public.admin_log for each row execute function public.touch_updated_date();
drop trigger if exists admin_log_created_by on public.admin_log;
create trigger admin_log_created_by before insert on public.admin_log for each row execute function public.set_created_by();
alter table public.admin_log enable row level security;
drop policy if exists admin_log_select on public.admin_log;
create policy admin_log_select on public.admin_log for select to authenticated using (public.is_admin());
drop policy if exists admin_log_insert on public.admin_log;
create policy admin_log_insert on public.admin_log for insert to authenticated with check (public.is_admin());
drop policy if exists admin_log_update on public.admin_log;
create policy admin_log_update on public.admin_log for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_log_delete on public.admin_log;
create policy admin_log_delete on public.admin_log for delete to authenticated using (public.is_admin());

-- ===================== AppSetting =====================
create table if not exists public.app_setting (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "chave" text,
  "valor" text,
  "tipo" text default 'texto',
  "descricao" text
);
create index if not exists app_setting_created_date_idx on public.app_setting (created_date desc);
drop trigger if exists app_setting_touch on public.app_setting;
create trigger app_setting_touch before update on public.app_setting for each row execute function public.touch_updated_date();
drop trigger if exists app_setting_created_by on public.app_setting;
create trigger app_setting_created_by before insert on public.app_setting for each row execute function public.set_created_by();
alter table public.app_setting enable row level security;
drop policy if exists app_setting_select on public.app_setting;
create policy app_setting_select on public.app_setting for select to authenticated using (public.is_admin());
drop policy if exists app_setting_insert on public.app_setting;
create policy app_setting_insert on public.app_setting for insert to authenticated with check (public.is_admin());
drop policy if exists app_setting_update on public.app_setting;
create policy app_setting_update on public.app_setting for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists app_setting_delete on public.app_setting;
create policy app_setting_delete on public.app_setting for delete to authenticated using (public.is_admin());

-- ===================== Benefit =====================
create table if not exists public.benefit (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "title" text,
  "description" text,
  "company_name" text,
  "image_url" text,
  "link_url" text,
  "whatsapp_link" text,
  "address" text,
  "city" text,
  "state" text,
  "map_link" text,
  "extra_info" text,
  "area_mode" text default 'brasil',
  "target_states" jsonb,
  "target_cities" jsonb,
  "start_date" text,
  "end_date" text,
  "paused" boolean default false,
  "audience_estimate" double precision default 0,
  "notifications_sent" double precision default 0
);
create index if not exists benefit_created_date_idx on public.benefit (created_date desc);
drop trigger if exists benefit_touch on public.benefit;
create trigger benefit_touch before update on public.benefit for each row execute function public.touch_updated_date();
drop trigger if exists benefit_created_by on public.benefit;
create trigger benefit_created_by before insert on public.benefit for each row execute function public.set_created_by();
alter table public.benefit enable row level security;
drop policy if exists benefit_select on public.benefit;
create policy benefit_select on public.benefit for select to authenticated using ((public.is_admin() or "paused" is distinct from true));
drop policy if exists benefit_insert on public.benefit;
create policy benefit_insert on public.benefit for insert to authenticated with check (public.is_admin());
drop policy if exists benefit_update on public.benefit;
create policy benefit_update on public.benefit for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists benefit_delete on public.benefit;
create policy benefit_delete on public.benefit for delete to authenticated using (public.is_admin());

-- ===================== BenefitClick =====================
create table if not exists public.benefit_click (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "benefit_id" text,
  "user_id" text,
  "link_url" text
);
create index if not exists benefit_click_created_date_idx on public.benefit_click (created_date desc);
create index if not exists benefit_click_user_id_idx on public.benefit_click (user_id);
drop trigger if exists benefit_click_touch on public.benefit_click;
create trigger benefit_click_touch before update on public.benefit_click for each row execute function public.touch_updated_date();
drop trigger if exists benefit_click_created_by on public.benefit_click;
create trigger benefit_click_created_by before insert on public.benefit_click for each row execute function public.set_created_by();
alter table public.benefit_click enable row level security;
drop policy if exists benefit_click_select on public.benefit_click;
create policy benefit_click_select on public.benefit_click for select to authenticated using (public.is_admin());
drop policy if exists benefit_click_insert on public.benefit_click;
create policy benefit_click_insert on public.benefit_click for insert to authenticated with check (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists benefit_click_update on public.benefit_click;
create policy benefit_click_update on public.benefit_click for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists benefit_click_delete on public.benefit_click;
create policy benefit_click_delete on public.benefit_click for delete to authenticated using (public.is_admin());

-- ===================== BenefitView =====================
create table if not exists public.benefit_view (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "benefit_id" text,
  "user_id" text
);
create index if not exists benefit_view_created_date_idx on public.benefit_view (created_date desc);
create index if not exists benefit_view_user_id_idx on public.benefit_view (user_id);
drop trigger if exists benefit_view_touch on public.benefit_view;
create trigger benefit_view_touch before update on public.benefit_view for each row execute function public.touch_updated_date();
drop trigger if exists benefit_view_created_by on public.benefit_view;
create trigger benefit_view_created_by before insert on public.benefit_view for each row execute function public.set_created_by();
alter table public.benefit_view enable row level security;
drop policy if exists benefit_view_select on public.benefit_view;
create policy benefit_view_select on public.benefit_view for select to authenticated using (public.is_admin());
drop policy if exists benefit_view_insert on public.benefit_view;
create policy benefit_view_insert on public.benefit_view for insert to authenticated with check (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists benefit_view_update on public.benefit_view;
create policy benefit_view_update on public.benefit_view for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists benefit_view_delete on public.benefit_view;
create policy benefit_view_delete on public.benefit_view for delete to authenticated using (public.is_admin());

-- ===================== EmergencyAlert =====================
create table if not exists public.emergency_alert (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "user_name" text,
  "user_foto" text,
  "tipo" text,
  "latitude" double precision,
  "longitude" double precision,
  "bairro" text,
  "status" text default 'sos_acionado',
  "notificados_count" double precision default 0,
  "aceitaram_count" double precision default 0,
  "resolved_at" text
);
create index if not exists emergency_alert_created_date_idx on public.emergency_alert (created_date desc);
create index if not exists emergency_alert_user_id_idx on public.emergency_alert (user_id);
drop trigger if exists emergency_alert_touch on public.emergency_alert;
create trigger emergency_alert_touch before update on public.emergency_alert for each row execute function public.touch_updated_date();
drop trigger if exists emergency_alert_created_by on public.emergency_alert;
create trigger emergency_alert_created_by before insert on public.emergency_alert for each row execute function public.set_created_by();
alter table public.emergency_alert enable row level security;
drop policy if exists emergency_alert_select on public.emergency_alert;
create policy emergency_alert_select on public.emergency_alert for select to authenticated using (true);
drop policy if exists emergency_alert_insert on public.emergency_alert;
create policy emergency_alert_insert on public.emergency_alert for insert to authenticated with check (true);
drop policy if exists emergency_alert_update on public.emergency_alert;
create policy emergency_alert_update on public.emergency_alert for update to authenticated using (true) with check (true);
drop policy if exists emergency_alert_delete on public.emergency_alert;
create policy emergency_alert_delete on public.emergency_alert for delete to authenticated using (true);

-- ===================== EmergencyResponder =====================
create table if not exists public.emergency_responder (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "emergency_id" text,
  "user_id" text,
  "user_name" text,
  "user_foto" text,
  "distance" double precision,
  "status" text default 'notificado',
  "accepted_at" text,
  "arrived_at" text
);
create index if not exists emergency_responder_created_date_idx on public.emergency_responder (created_date desc);
create index if not exists emergency_responder_user_id_idx on public.emergency_responder (user_id);
drop trigger if exists emergency_responder_touch on public.emergency_responder;
create trigger emergency_responder_touch before update on public.emergency_responder for each row execute function public.touch_updated_date();
drop trigger if exists emergency_responder_created_by on public.emergency_responder;
create trigger emergency_responder_created_by before insert on public.emergency_responder for each row execute function public.set_created_by();
alter table public.emergency_responder enable row level security;
drop policy if exists emergency_responder_select on public.emergency_responder;
create policy emergency_responder_select on public.emergency_responder for select to authenticated using (true);
drop policy if exists emergency_responder_insert on public.emergency_responder;
create policy emergency_responder_insert on public.emergency_responder for insert to authenticated with check (true);
drop policy if exists emergency_responder_update on public.emergency_responder;
create policy emergency_responder_update on public.emergency_responder for update to authenticated using (true) with check (true);
drop policy if exists emergency_responder_delete on public.emergency_responder;
create policy emergency_responder_delete on public.emergency_responder for delete to authenticated using (true);

-- ===================== IdentityVerification =====================
create table if not exists public.identity_verification (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "user_name" text,
  "nome_verificacao" text,
  "nome_completo" text,
  "cep_verificacao" text,
  "cep" text,
  "estado" text,
  "cidade" text,
  "bairro" text,
  "rua" text,
  "numero" text,
  "complemento" text,
  "telefone" text,
  "email" text,
  "nome_diverge" boolean default false,
  "documento" text,
  "documento_type" text default 'cnh',
  "foto_documento" text,
  "foto_frente" text,
  "foto_verso" text,
  "selfie_documento" text,
  "foto_usuario" text,
  "video_verificacao" text,
  "termos_aceitos" boolean default false,
  "termos_data" text,
  "termos_versao" text,
  "status" text default 'pendente',
  "motivo_reprovacao" text,
  "data_analise" text,
  "admin_responsavel" text
);
create index if not exists identity_verification_created_date_idx on public.identity_verification (created_date desc);
create index if not exists identity_verification_user_id_idx on public.identity_verification (user_id);
drop trigger if exists identity_verification_touch on public.identity_verification;
create trigger identity_verification_touch before update on public.identity_verification for each row execute function public.touch_updated_date();
drop trigger if exists identity_verification_created_by on public.identity_verification;
create trigger identity_verification_created_by before insert on public.identity_verification for each row execute function public.set_created_by();
alter table public.identity_verification enable row level security;
drop policy if exists identity_verification_select on public.identity_verification;
create policy identity_verification_select on public.identity_verification for select to authenticated using (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists identity_verification_insert on public.identity_verification;
create policy identity_verification_insert on public.identity_verification for insert to authenticated with check (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists identity_verification_update on public.identity_verification;
create policy identity_verification_update on public.identity_verification for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists identity_verification_delete on public.identity_verification;
create policy identity_verification_delete on public.identity_verification for delete to authenticated using (public.is_admin());

-- ===================== LeaderAction =====================
create table if not exists public.leader_action (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "leader_id" text,
  "leader_name" text,
  "estado" text,
  "action" text,
  "alert_id" text,
  "alert_tipo" text,
  "regiao" text,
  "raio_km" double precision,
  "destinatarios_estimados" double precision default 0
);
create index if not exists leader_action_created_date_idx on public.leader_action (created_date desc);
drop trigger if exists leader_action_touch on public.leader_action;
create trigger leader_action_touch before update on public.leader_action for each row execute function public.touch_updated_date();
drop trigger if exists leader_action_created_by on public.leader_action;
create trigger leader_action_created_by before insert on public.leader_action for each row execute function public.set_created_by();
alter table public.leader_action enable row level security;
drop policy if exists leader_action_select on public.leader_action;
create policy leader_action_select on public.leader_action for select to authenticated using (public.is_admin());
drop policy if exists leader_action_insert on public.leader_action;
create policy leader_action_insert on public.leader_action for insert to authenticated with check (public.is_admin());
drop policy if exists leader_action_update on public.leader_action;
create policy leader_action_update on public.leader_action for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists leader_action_delete on public.leader_action;
create policy leader_action_delete on public.leader_action for delete to authenticated using (public.is_admin());

-- ===================== Message =====================
create table if not exists public.message (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "emergency_id" text,
  "sender_id" text,
  "sender_name" text,
  "message" text,
  "is_quick" boolean default false
);
create index if not exists message_created_date_idx on public.message (created_date desc);
drop trigger if exists message_touch on public.message;
create trigger message_touch before update on public.message for each row execute function public.touch_updated_date();
drop trigger if exists message_created_by on public.message;
create trigger message_created_by before insert on public.message for each row execute function public.set_created_by();
alter table public.message enable row level security;
drop policy if exists message_select on public.message;
create policy message_select on public.message for select to authenticated using (true);
drop policy if exists message_insert on public.message;
create policy message_insert on public.message for insert to authenticated with check (true);
drop policy if exists message_update on public.message;
create policy message_update on public.message for update to authenticated using (true) with check (true);
drop policy if exists message_delete on public.message;
create policy message_delete on public.message for delete to authenticated using (true);

-- ===================== Notification =====================
create table if not exists public.notification (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "type" text,
  "title" text,
  "body" text,
  "emergency_id" text,
  "benefit_id" text,
  "read" boolean default false
);
create index if not exists notification_created_date_idx on public.notification (created_date desc);
create index if not exists notification_user_id_idx on public.notification (user_id);
drop trigger if exists notification_touch on public.notification;
create trigger notification_touch before update on public.notification for each row execute function public.touch_updated_date();
drop trigger if exists notification_created_by on public.notification;
create trigger notification_created_by before insert on public.notification for each row execute function public.set_created_by();
alter table public.notification enable row level security;
drop policy if exists notification_select on public.notification;
create policy notification_select on public.notification for select to authenticated using (true);
drop policy if exists notification_insert on public.notification;
create policy notification_insert on public.notification for insert to authenticated with check (true);
drop policy if exists notification_update on public.notification;
create policy notification_update on public.notification for update to authenticated using (true) with check (true);
drop policy if exists notification_delete on public.notification;
create policy notification_delete on public.notification for delete to authenticated using (true);

-- ===================== ProximityAlert =====================
create table if not exists public.proximity_alert (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "user_name" text,
  "user_foto" text,
  "user_verificado" boolean default false,
  "message" text,
  "audio_url" text,
  "has_audio" boolean default false,
  "latitude" double precision,
  "longitude" double precision,
  "radius_meters" double precision default 500,
  "estado" text,
  "cidade" text,
  "status" text default 'ativo',
  "recipients_count" double precision default 0,
  "views_count" double precision default 0,
  "likes_count" double precision default 0,
  "thanks_count" double precision default 0,
  "expires_at" text,
  "removed_by_admin" boolean default false
);
create index if not exists proximity_alert_created_date_idx on public.proximity_alert (created_date desc);
create index if not exists proximity_alert_user_id_idx on public.proximity_alert (user_id);
drop trigger if exists proximity_alert_touch on public.proximity_alert;
create trigger proximity_alert_touch before update on public.proximity_alert for each row execute function public.touch_updated_date();
drop trigger if exists proximity_alert_created_by on public.proximity_alert;
create trigger proximity_alert_created_by before insert on public.proximity_alert for each row execute function public.set_created_by();
alter table public.proximity_alert enable row level security;
drop policy if exists proximity_alert_select on public.proximity_alert;
create policy proximity_alert_select on public.proximity_alert for select to authenticated using (public.is_admin());
drop policy if exists proximity_alert_insert on public.proximity_alert;
create policy proximity_alert_insert on public.proximity_alert for insert to authenticated with check (public.is_admin());
drop policy if exists proximity_alert_update on public.proximity_alert;
create policy proximity_alert_update on public.proximity_alert for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists proximity_alert_delete on public.proximity_alert;
create policy proximity_alert_delete on public.proximity_alert for delete to authenticated using (public.is_admin());

-- ===================== ProximityAlertReaction =====================
create table if not exists public.proximity_alert_reaction (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "alert_id" text,
  "user_id" text,
  "type" text
);
create index if not exists proximity_alert_reaction_created_date_idx on public.proximity_alert_reaction (created_date desc);
create index if not exists proximity_alert_reaction_user_id_idx on public.proximity_alert_reaction (user_id);
drop trigger if exists proximity_alert_reaction_touch on public.proximity_alert_reaction;
create trigger proximity_alert_reaction_touch before update on public.proximity_alert_reaction for each row execute function public.touch_updated_date();
drop trigger if exists proximity_alert_reaction_created_by on public.proximity_alert_reaction;
create trigger proximity_alert_reaction_created_by before insert on public.proximity_alert_reaction for each row execute function public.set_created_by();
alter table public.proximity_alert_reaction enable row level security;
drop policy if exists proximity_alert_reaction_select on public.proximity_alert_reaction;
create policy proximity_alert_reaction_select on public.proximity_alert_reaction for select to authenticated using (public.is_admin());
drop policy if exists proximity_alert_reaction_insert on public.proximity_alert_reaction;
create policy proximity_alert_reaction_insert on public.proximity_alert_reaction for insert to authenticated with check (public.is_admin());
drop policy if exists proximity_alert_reaction_update on public.proximity_alert_reaction;
create policy proximity_alert_reaction_update on public.proximity_alert_reaction for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists proximity_alert_reaction_delete on public.proximity_alert_reaction;
create policy proximity_alert_reaction_delete on public.proximity_alert_reaction for delete to authenticated using (public.is_admin());

-- ===================== ProximityAlertRecipient =====================
create table if not exists public.proximity_alert_recipient (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "alert_id" text,
  "user_id" text,
  "distance" double precision,
  "read" boolean default false
);
create index if not exists proximity_alert_recipient_created_date_idx on public.proximity_alert_recipient (created_date desc);
create index if not exists proximity_alert_recipient_user_id_idx on public.proximity_alert_recipient (user_id);
drop trigger if exists proximity_alert_recipient_touch on public.proximity_alert_recipient;
create trigger proximity_alert_recipient_touch before update on public.proximity_alert_recipient for each row execute function public.touch_updated_date();
drop trigger if exists proximity_alert_recipient_created_by on public.proximity_alert_recipient;
create trigger proximity_alert_recipient_created_by before insert on public.proximity_alert_recipient for each row execute function public.set_created_by();
alter table public.proximity_alert_recipient enable row level security;
drop policy if exists proximity_alert_recipient_select on public.proximity_alert_recipient;
create policy proximity_alert_recipient_select on public.proximity_alert_recipient for select to authenticated using (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists proximity_alert_recipient_insert on public.proximity_alert_recipient;
create policy proximity_alert_recipient_insert on public.proximity_alert_recipient for insert to authenticated with check (public.is_admin());
drop policy if exists proximity_alert_recipient_update on public.proximity_alert_recipient;
create policy proximity_alert_recipient_update on public.proximity_alert_recipient for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists proximity_alert_recipient_delete on public.proximity_alert_recipient;
create policy proximity_alert_recipient_delete on public.proximity_alert_recipient for delete to authenticated using (public.is_admin());

-- ===================== ProximityAlertView =====================
create table if not exists public.proximity_alert_view (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "alert_id" text,
  "user_id" text
);
create index if not exists proximity_alert_view_created_date_idx on public.proximity_alert_view (created_date desc);
create index if not exists proximity_alert_view_user_id_idx on public.proximity_alert_view (user_id);
drop trigger if exists proximity_alert_view_touch on public.proximity_alert_view;
create trigger proximity_alert_view_touch before update on public.proximity_alert_view for each row execute function public.touch_updated_date();
drop trigger if exists proximity_alert_view_created_by on public.proximity_alert_view;
create trigger proximity_alert_view_created_by before insert on public.proximity_alert_view for each row execute function public.set_created_by();
alter table public.proximity_alert_view enable row level security;
drop policy if exists proximity_alert_view_select on public.proximity_alert_view;
create policy proximity_alert_view_select on public.proximity_alert_view for select to authenticated using (public.is_admin());
drop policy if exists proximity_alert_view_insert on public.proximity_alert_view;
create policy proximity_alert_view_insert on public.proximity_alert_view for insert to authenticated with check (public.is_admin());
drop policy if exists proximity_alert_view_update on public.proximity_alert_view;
create policy proximity_alert_view_update on public.proximity_alert_view for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists proximity_alert_view_delete on public.proximity_alert_view;
create policy proximity_alert_view_delete on public.proximity_alert_view for delete to authenticated using (public.is_admin());

-- ===================== PushDevice =====================
create table if not exists public.push_device (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "endpoint" text,
  "p256dh" text,
  "auth_key" text,
  "platform" text default 'web',
  "user_agent" text,
  "active" boolean default true,
  "permission" text default 'granted',
  "last_used" text
);
create index if not exists push_device_created_date_idx on public.push_device (created_date desc);
create index if not exists push_device_user_id_idx on public.push_device (user_id);
drop trigger if exists push_device_touch on public.push_device;
create trigger push_device_touch before update on public.push_device for each row execute function public.touch_updated_date();
drop trigger if exists push_device_created_by on public.push_device;
create trigger push_device_created_by before insert on public.push_device for each row execute function public.set_created_by();
alter table public.push_device enable row level security;
drop policy if exists push_device_select on public.push_device;
create policy push_device_select on public.push_device for select to authenticated using (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists push_device_insert on public.push_device;
create policy push_device_insert on public.push_device for insert to authenticated with check (("user_id" = auth.uid()::text or public.is_admin()));
drop policy if exists push_device_update on public.push_device;
create policy push_device_update on public.push_device for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists push_device_delete on public.push_device;
create policy push_device_delete on public.push_device for delete to authenticated using (public.is_admin());

-- ===================== PushLog =====================
create table if not exists public.push_log (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "push_type" text,
  "user_id" text,
  "device_id" text,
  "emergency_id" text,
  "regional_alert_id" text,
  "title" text,
  "status" text default 'enviado',
  "channel" text,
  "error" text,
  "delivered" boolean default false,
  "opened" boolean default false,
  "accepted" boolean default false,
  "ignored" boolean default false
);
create index if not exists push_log_created_date_idx on public.push_log (created_date desc);
create index if not exists push_log_user_id_idx on public.push_log (user_id);
drop trigger if exists push_log_touch on public.push_log;
create trigger push_log_touch before update on public.push_log for each row execute function public.touch_updated_date();
drop trigger if exists push_log_created_by on public.push_log;
create trigger push_log_created_by before insert on public.push_log for each row execute function public.set_created_by();
alter table public.push_log enable row level security;
drop policy if exists push_log_select on public.push_log;
create policy push_log_select on public.push_log for select to authenticated using (public.is_admin());
drop policy if exists push_log_insert on public.push_log;
create policy push_log_insert on public.push_log for insert to authenticated with check (public.is_admin());
drop policy if exists push_log_update on public.push_log;
create policy push_log_update on public.push_log for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists push_log_delete on public.push_log;
create policy push_log_delete on public.push_log for delete to authenticated using (public.is_admin());

-- ===================== Rating =====================
create table if not exists public.rating (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "emergency_id" text,
  "evaluator_id" text,
  "evaluated_user_id" text,
  "rating" double precision,
  "comment" text,
  "tags" jsonb
);
create index if not exists rating_created_date_idx on public.rating (created_date desc);
drop trigger if exists rating_touch on public.rating;
create trigger rating_touch before update on public.rating for each row execute function public.touch_updated_date();
drop trigger if exists rating_created_by on public.rating;
create trigger rating_created_by before insert on public.rating for each row execute function public.set_created_by();
alter table public.rating enable row level security;
drop policy if exists rating_select on public.rating;
create policy rating_select on public.rating for select to authenticated using (true);
drop policy if exists rating_insert on public.rating;
create policy rating_insert on public.rating for insert to authenticated with check (true);
drop policy if exists rating_update on public.rating;
create policy rating_update on public.rating for update to authenticated using (true) with check (true);
drop policy if exists rating_delete on public.rating;
create policy rating_delete on public.rating for delete to authenticated using (true);

-- ===================== RegionalAlert =====================
create table if not exists public.regional_alert (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "leader_id" text,
  "leader_name" text,
  "estado" text,
  "cidade" text,
  "cep" text,
  "raio_km" double precision default 10,
  "center_lat" double precision,
  "center_lng" double precision,
  "area_mode" text default 'estado',
  "tipo" text,
  "titulo" text,
  "descricao" text,
  "data_evento" text,
  "horario" text,
  "local" text,
  "destinatarios_estimados" double precision default 0
);
create index if not exists regional_alert_created_date_idx on public.regional_alert (created_date desc);
drop trigger if exists regional_alert_touch on public.regional_alert;
create trigger regional_alert_touch before update on public.regional_alert for each row execute function public.touch_updated_date();
drop trigger if exists regional_alert_created_by on public.regional_alert;
create trigger regional_alert_created_by before insert on public.regional_alert for each row execute function public.set_created_by();
alter table public.regional_alert enable row level security;
drop policy if exists regional_alert_select on public.regional_alert;
create policy regional_alert_select on public.regional_alert for select to authenticated using (true);
drop policy if exists regional_alert_insert on public.regional_alert;
create policy regional_alert_insert on public.regional_alert for insert to authenticated with check (true);
drop policy if exists regional_alert_update on public.regional_alert;
create policy regional_alert_update on public.regional_alert for update to authenticated using (true) with check (true);
drop policy if exists regional_alert_delete on public.regional_alert;
create policy regional_alert_delete on public.regional_alert for delete to authenticated using (true);

-- ===================== Report =====================
create table if not exists public.report (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "reporter_id" text,
  "reporter_name" text,
  "reported_user_id" text,
  "reported_user_name" text,
  "emergency_id" text,
  "category" text,
  "description" text,
  "status" text default 'aberta'
);
create index if not exists report_created_date_idx on public.report (created_date desc);
drop trigger if exists report_touch on public.report;
create trigger report_touch before update on public.report for each row execute function public.touch_updated_date();
drop trigger if exists report_created_by on public.report;
create trigger report_created_by before insert on public.report for each row execute function public.set_created_by();
alter table public.report enable row level security;
drop policy if exists report_select on public.report;
create policy report_select on public.report for select to authenticated using (("reporter_id" = auth.uid()::text or public.is_admin()));
drop policy if exists report_insert on public.report;
create policy report_insert on public.report for insert to authenticated with check ("reporter_id" = auth.uid()::text);
drop policy if exists report_update on public.report;
create policy report_update on public.report for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists report_delete on public.report;
create policy report_delete on public.report for delete to authenticated using (public.is_admin());

-- ===================== Subscription =====================
create table if not exists public.subscription (
  "id" uuid primary key default gen_random_uuid(),
  "created_date" timestamptz not null default now(),
  "updated_date" timestamptz not null default now(),
  "created_by" text,
  "created_by_id" uuid,
  "extra" jsonb not null default '{}'::jsonb,
  "user_id" text,
  "user_name" text,
  "status" text default 'pagamento_pendente',
  "amount" double precision default 50,
  "start_date" text,
  "expiration_date" text,
  "payment_id" text
);
create index if not exists subscription_created_date_idx on public.subscription (created_date desc);
create index if not exists subscription_user_id_idx on public.subscription (user_id);
drop trigger if exists subscription_touch on public.subscription;
create trigger subscription_touch before update on public.subscription for each row execute function public.touch_updated_date();
drop trigger if exists subscription_created_by on public.subscription;
create trigger subscription_created_by before insert on public.subscription for each row execute function public.set_created_by();
alter table public.subscription enable row level security;
drop policy if exists subscription_select on public.subscription;
create policy subscription_select on public.subscription for select to authenticated using (true);
drop policy if exists subscription_insert on public.subscription;
create policy subscription_insert on public.subscription for insert to authenticated with check (true);
drop policy if exists subscription_update on public.subscription;
create policy subscription_update on public.subscription for update to authenticated using (true) with check (true);
drop policy if exists subscription_delete on public.subscription;
create policy subscription_delete on public.subscription for delete to authenticated using (true);

-- ===================== Tempo real =====================
do $$
declare t text;
begin
  foreach t in array array['users', 'admin_log', 'app_setting', 'benefit', 'benefit_click', 'benefit_view', 'emergency_alert', 'emergency_responder', 'identity_verification', 'leader_action', 'message', 'notification', 'proximity_alert', 'proximity_alert_reaction', 'proximity_alert_recipient', 'proximity_alert_view', 'push_device', 'push_log', 'rating', 'regional_alert', 'report', 'subscription'] loop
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
