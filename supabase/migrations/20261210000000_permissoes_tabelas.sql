-- Projetos novos do Supabase não dão mais acesso automático às tabelas para
-- os papéis da Data API. Sem isto, o app recebe "permission denied for table users".
--
-- O acesso continua controlado linha a linha pelas regras (RLS) da migração
-- inicial: estes GRANTs só permitem que essas regras sejam avaliadas.

grant usage on schema public to anon, authenticated, service_role;

-- Usuários logados: todas as tabelas (as políticas RLS decidem o que cada um vê).
grant select, insert, update, delete on all tables in schema public to authenticated;
-- Funções do servidor (service_role ignora RLS, mas precisa do GRANT).
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Visitantes sem login não acessam nenhuma tabela (todas as políticas são
-- "to authenticated"); fica explícito para não depender do padrão do projeto.
revoke all on all tables in schema public from anon;

-- Tabelas e funções criadas em migrações futuras recebem as mesmas permissões.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
alter default privileges in schema public grant execute on functions to authenticated, service_role;
