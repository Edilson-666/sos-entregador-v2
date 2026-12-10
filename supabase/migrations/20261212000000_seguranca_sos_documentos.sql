-- Segurança antes da Play Store:
--   1) Documentos de identidade numa pasta PRIVADA ("documentos").
--   2) Cada um só mexe no que é seu: SOS, respondentes, mensagens,
--      notificações e avaliações. O admin continua vendo tudo.
--   3) Limite de 1 SOS a cada 5 minutos por pessoa.

-- ===================== 1) Pasta privada de documentos =====================
insert into storage.buckets (id, name, public)
values ('documentos', 'documentos', false)
on conflict (id) do update set public = false;

-- Cada um envia só para a própria pasta ("<id do usuário>/arquivo").
drop policy if exists documentos_insert on storage.objects;
create policy documentos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Só o dono e o admin conseguem abrir (gerar link temporário).
drop policy if exists documentos_select on storage.objects;
create policy documentos_select on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ===================== Funções de apoio =====================
-- "security definer": consultam as tabelas sem cair nas próprias regras (RLS).

-- A pessoa criou esse SOS?
create or replace function public.emergency_owner(eid text, uid text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if eid is null or uid is null then return false; end if;
  return exists (select 1 from public.emergency_alert where id = eid::uuid and user_id = uid);
exception when invalid_text_representation then
  return false;
end $$;

-- A pessoa faz parte desse SOS (criou ou foi chamada para ajudar)?
create or replace function public.emergency_member(eid text, uid text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if eid is null or uid is null then return false; end if;
  return public.emergency_owner(eid, uid)
    or exists (select 1 from public.emergency_responder where emergency_id = eid and user_id = uid);
end $$;

-- A pessoa já avaliou esse SOS?
create or replace function public.already_rated(eid text, uid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rating where emergency_id = eid and evaluator_id = uid);
$$;

grant execute on function public.emergency_owner(text, text) to authenticated, service_role;
grant execute on function public.emergency_member(text, text) to authenticated, service_role;
grant execute on function public.already_rated(text, text) to authenticated, service_role;

-- ===================== 2) Regras por tabela =====================

-- SOS: vê e atualiza quem criou ou foi chamado. Só cria o próprio. Só o admin apaga.
drop policy if exists emergency_alert_select on public.emergency_alert;
create policy emergency_alert_select on public.emergency_alert for select to authenticated
  using (public.is_admin() or (public.is_approved() and public.emergency_member(id::text, auth.uid()::text)));
drop policy if exists emergency_alert_insert on public.emergency_alert;
create policy emergency_alert_insert on public.emergency_alert for insert to authenticated
  with check (public.is_approved() and "user_id" = auth.uid()::text);
drop policy if exists emergency_alert_update on public.emergency_alert;
create policy emergency_alert_update on public.emergency_alert for update to authenticated
  using (public.is_admin() or (public.is_approved() and public.emergency_member(id::text, auth.uid()::text)))
  with check (public.is_admin() or (public.is_approved() and public.emergency_member(id::text, auth.uid()::text)));
drop policy if exists emergency_alert_delete on public.emergency_alert;
create policy emergency_alert_delete on public.emergency_alert for delete to authenticated
  using (public.is_admin());

-- Quem foi chamado para ajudar: quem criou o SOS vê todos e cadastra;
-- cada ajudante vê e atualiza só o próprio registro (aceitar, chegar, recusar).
drop policy if exists emergency_responder_select on public.emergency_responder;
create policy emergency_responder_select on public.emergency_responder for select to authenticated
  using (public.is_admin() or (public.is_approved() and (
    "user_id" = auth.uid()::text or public.emergency_owner("emergency_id", auth.uid()::text))));
drop policy if exists emergency_responder_insert on public.emergency_responder;
create policy emergency_responder_insert on public.emergency_responder for insert to authenticated
  with check (public.is_approved() and public.emergency_owner("emergency_id", auth.uid()::text));
drop policy if exists emergency_responder_update on public.emergency_responder;
create policy emergency_responder_update on public.emergency_responder for update to authenticated
  using (public.is_admin() or (public.is_approved() and "user_id" = auth.uid()::text))
  with check (public.is_admin() or (public.is_approved() and "user_id" = auth.uid()::text));
drop policy if exists emergency_responder_delete on public.emergency_responder;
create policy emergency_responder_delete on public.emergency_responder for delete to authenticated
  using (public.is_admin());

-- Chat do SOS: só quem faz parte do SOS lê e escreve, e sempre em nome próprio.
drop policy if exists message_select on public.message;
create policy message_select on public.message for select to authenticated
  using (public.is_admin() or (public.is_approved() and public.emergency_member("emergency_id", auth.uid()::text)));
drop policy if exists message_insert on public.message;
create policy message_insert on public.message for insert to authenticated
  with check (public.is_approved() and "sender_id" = auth.uid()::text
    and public.emergency_member("emergency_id", auth.uid()::text));
drop policy if exists message_update on public.message;
create policy message_update on public.message for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists message_delete on public.message;
create policy message_delete on public.message for delete to authenticated
  using (public.is_admin());

-- Notificações: cada um vê, marca como lida e apaga só as suas.
-- Criar para outra pessoa só dentro de um SOS em que as duas fazem parte
-- (ex.: "Entregador a caminho!"). O servidor cria as demais.
drop policy if exists notification_select on public.notification;
create policy notification_select on public.notification for select to authenticated
  using (public.is_admin() or "user_id" = auth.uid()::text);
drop policy if exists notification_insert on public.notification;
create policy notification_insert on public.notification for insert to authenticated
  with check (public.is_admin() or (public.is_approved() and (
    "user_id" = auth.uid()::text
    or (public.emergency_member("emergency_id", auth.uid()::text)
        and public.emergency_member("emergency_id", "user_id")))));
drop policy if exists notification_update on public.notification;
create policy notification_update on public.notification for update to authenticated
  using (public.is_admin() or "user_id" = auth.uid()::text)
  with check (public.is_admin() or "user_id" = auth.uid()::text);
drop policy if exists notification_delete on public.notification;
create policy notification_delete on public.notification for delete to authenticated
  using (public.is_admin() or "user_id" = auth.uid()::text);

-- Avaliações: quem pediu o SOS avalia, uma vez, alguém que foi chamado.
-- Ninguém muda nem apaga avaliação (só o admin).
drop policy if exists rating_select on public.rating;
create policy rating_select on public.rating for select to authenticated
  using (public.is_admin() or "evaluator_id" = auth.uid()::text or "evaluated_user_id" = auth.uid()::text);
drop policy if exists rating_insert on public.rating;
create policy rating_insert on public.rating for insert to authenticated
  with check (public.is_approved()
    and "evaluator_id" = auth.uid()::text
    and "evaluated_user_id" <> auth.uid()::text
    and public.emergency_owner("emergency_id", auth.uid()::text)
    and public.emergency_member("emergency_id", "evaluated_user_id")
    and not public.already_rated("emergency_id", auth.uid()::text));
drop policy if exists rating_update on public.rating;
create policy rating_update on public.rating for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists rating_delete on public.rating;
create policy rating_delete on public.rating for delete to authenticated
  using (public.is_admin());

-- Alertas regionais: todos os aprovados leem; quem cria é o servidor (líderes).
drop policy if exists regional_alert_insert on public.regional_alert;
create policy regional_alert_insert on public.regional_alert for insert to authenticated
  with check (public.is_admin());
drop policy if exists regional_alert_update on public.regional_alert;
create policy regional_alert_update on public.regional_alert for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists regional_alert_delete on public.regional_alert;
create policy regional_alert_delete on public.regional_alert for delete to authenticated
  using (public.is_admin());

-- Assinaturas (não usadas no app hoje): cada um vê a sua; só o admin mexe.
drop policy if exists subscription_select on public.subscription;
create policy subscription_select on public.subscription for select to authenticated
  using (public.is_admin() or "user_id" = auth.uid()::text);
drop policy if exists subscription_insert on public.subscription;
create policy subscription_insert on public.subscription for insert to authenticated
  with check (public.is_admin());
drop policy if exists subscription_update on public.subscription;
create policy subscription_update on public.subscription for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists subscription_delete on public.subscription;
create policy subscription_delete on public.subscription for delete to authenticated
  using (public.is_admin());

-- ===================== Reputação calculada pelo banco =====================
-- Antes o app tentava gravar a reputação de outra pessoa, o que as regras
-- não permitem. Agora o banco recalcula a média a cada nova avaliação.
create or replace function public.protect_user_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin()
     or current_setting('app.trusted_update', true) = 'on' then
    return new;
  end if;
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

create or replace function public.rating_update_reputation() returns trigger
language plpgsql security definer set search_path = public as $$
declare avg_rating double precision;
begin
  select round(avg(rating)::numeric, 1) into avg_rating
  from public.rating where evaluated_user_id = new.evaluated_user_id and rating is not null;
  perform set_config('app.trusted_update', 'on', true);
  update public.users set reputacao = coalesce(avg_rating, 5) where id::text = new.evaluated_user_id;
  perform set_config('app.trusted_update', 'off', true);
  return new;
end $$;

drop trigger if exists rating_reputation on public.rating;
create trigger rating_reputation after insert on public.rating
  for each row execute function public.rating_update_reputation();

-- ===================== 3) Limite de SOS =====================
create or replace function public.sos_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if exists (
    select 1 from public.emergency_alert
    where user_id = new.user_id and created_date > now() - interval '5 minutes'
  ) then
    raise exception 'Você já enviou um SOS há menos de 5 minutos. Se for urgente, ligue 190 (Polícia) ou 192 (SAMU).'
      using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists emergency_alert_rate_limit on public.emergency_alert;
create trigger emergency_alert_rate_limit before insert on public.emergency_alert
  for each row execute function public.sos_rate_limit();
