-- Limites de arquivos: protege o espaço grátis do Supabase contra arquivos
-- enormes ou de tipo estranho.
--   uploads (pública): fotos de perfil, imagens de benefícios e áudios dos alertas.
--   documentos (privada): fotos dos documentos de identidade.
update storage.buckets
set file_size_limit = 10485760, -- 10 MB
    allowed_mime_types = array['image/*', 'audio/*']
where id = 'uploads';

update storage.buckets
set file_size_limit = 10485760, -- 10 MB
    allowed_mime_types = array['image/*']
where id = 'documentos';

-- "Disponível" começava desligado e quase ninguém percebia, então não recebia
-- SOS. Agora a conta já fica disponível ao ser aprovada (verificationReview).
-- Uma vez só: liga para quem já está aprovado hoje. A pessoa pode desligar
-- na tela inicial.
update public.users
set disponibilidade = true
where status_verificacao = 'verificado'
  and disponibilidade is distinct from true;
