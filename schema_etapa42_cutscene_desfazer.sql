-- Desfaz a etapa 42. ATENÇÃO: apaga a lista de cutscenes. Os arquivos do bucket mesa-videos
-- devem ser apagados antes pelo painel do Supabase (Storage).
drop policy if exists mesa_videos_ler on storage.objects;
drop policy if exists mesa_videos_enviar on storage.objects;
drop policy if exists mesa_videos_apagar on storage.objects;
drop table if exists public.mesa_videos;
alter table public.mesas drop constraint if exists mesas_cutscene_limite;
alter table public.mesas drop column if exists cutscene;
drop function if exists public.agora_ms();
