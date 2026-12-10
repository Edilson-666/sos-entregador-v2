-- Correção: entregador aprovado não conseguia enviar SOS
-- ("new row violates row-level security policy for table emergency_alert").
--
-- O app cria o SOS e já pede o registro de volta (insert ... returning).
-- A regra de leitura usava só emergency_member(), que consulta a própria
-- tabela e ainda não enxerga a linha que está sendo criada. Resultado: o
-- banco recusava. O admin passava porque tem is_admin().
--
-- Agora o dono é reconhecido direto pela coluna user_id, sem consulta extra.

drop policy if exists emergency_alert_select on public.emergency_alert;
create policy emergency_alert_select on public.emergency_alert for select to authenticated
  using (
    public.is_admin()
    or (public.is_approved() and (
      "user_id" = auth.uid()::text
      or public.emergency_member(id::text, auth.uid()::text)))
  );

drop policy if exists emergency_alert_update on public.emergency_alert;
create policy emergency_alert_update on public.emergency_alert for update to authenticated
  using (
    public.is_admin()
    or (public.is_approved() and (
      "user_id" = auth.uid()::text
      or public.emergency_member(id::text, auth.uid()::text)))
  )
  with check (
    public.is_admin()
    or (public.is_approved() and (
      "user_id" = auth.uid()::text
      or public.emergency_member(id::text, auth.uid()::text)))
  );

-- Mesmo problema ao "Aceitar ajuda" / "Cheguei": o ajudante cria um aviso
-- para o dono do SOS e o app pede o registro de volta, mas só o destinatário
-- podia ler. Quem criou o aviso agora também consegue lê-lo.
drop policy if exists notification_select on public.notification;
create policy notification_select on public.notification for select to authenticated
  using (
    public.is_admin()
    or "user_id" = auth.uid()::text
    or "created_by_id" = auth.uid()
  );
