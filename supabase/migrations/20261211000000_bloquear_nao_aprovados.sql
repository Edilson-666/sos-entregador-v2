-- Quem ainda não foi aprovado pelo admin não usa o app pelo servidor.
--
-- Antes só a tela do app (ApprovalGate) barrava. Agora o banco também barra:
-- um usuário "pendente", "em_analise" ou "reprovado" não lê nem grava SOS,
-- mensagens, avaliações, alertas, notificações, benefícios etc.
--
-- Continua liberado para quem está esperando aprovação:
--   - ler e editar o próprio perfil (tabela users);
--   - enviar os documentos (identity_verification e arquivos em "uploads");
--   - cadastrar o celular para receber push (push_device).
--
-- A regra é a mesma do app (src/components/ApprovalGate.jsx) e do servidor
-- (supabase/functions/_shared/approval.ts): admin, líder estadual ou verificado.

create or replace function public.is_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and (role in ('admin', 'lider_estadual') or status_verificacao = 'verificado')
  );
$$;

grant execute on function public.is_approved() to authenticated, service_role;

-- Tabelas que estavam abertas para qualquer usuário logado ("true"):
-- passam a exigir aprovação. Para quem já é aprovado, nada muda.
do $$
declare t text;
begin
  foreach t in array array[
    'emergency_alert', 'emergency_responder', 'message', 'notification',
    'rating', 'regional_alert', 'subscription'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_approved())', t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_approved())', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_approved()) with check (public.is_approved())', t || '_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_approved())', t || '_delete', t);
  end loop;
end $$;

-- Benefícios: só aprovados veem (o admin continua vendo tudo).
drop policy if exists benefit_select on public.benefit;
create policy benefit_select on public.benefit for select to authenticated
  using (public.is_admin() or (public.is_approved() and "paused" is distinct from true));

drop policy if exists benefit_click_insert on public.benefit_click;
create policy benefit_click_insert on public.benefit_click for insert to authenticated
  with check (public.is_admin() or ("user_id" = auth.uid()::text and public.is_approved()));

drop policy if exists benefit_view_insert on public.benefit_view;
create policy benefit_view_insert on public.benefit_view for insert to authenticated
  with check (public.is_admin() or ("user_id" = auth.uid()::text and public.is_approved()));

-- Alertas de proximidade recebidos e denúncias: só aprovados.
drop policy if exists proximity_alert_recipient_select on public.proximity_alert_recipient;
create policy proximity_alert_recipient_select on public.proximity_alert_recipient for select to authenticated
  using (public.is_admin() or ("user_id" = auth.uid()::text and public.is_approved()));

drop policy if exists report_select on public.report;
create policy report_select on public.report for select to authenticated
  using (public.is_admin() or ("reporter_id" = auth.uid()::text and public.is_approved()));
drop policy if exists report_insert on public.report;
create policy report_insert on public.report for insert to authenticated
  with check ("reporter_id" = auth.uid()::text and public.is_approved());
