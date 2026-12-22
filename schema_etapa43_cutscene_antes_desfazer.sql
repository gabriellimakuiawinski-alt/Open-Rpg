-- Desfaz a etapa 43 (volta a regra de leitura da etapa 42).
drop policy if exists mesa_videos_ler on storage.objects;
create policy mesa_videos_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-videos' and exists (
    select 1 from public.mesas m where m.id::text = split_part(name, '/', 1)
      and (public.eh_mestre(m.id) or (public.eh_membro(m.id) and m.cutscene ->> 'v' = split_part(name, '/', 2)))));
alter table public.mesas drop constraint if exists mesas_cutscene_antes_limite;
alter table public.mesas drop column if exists cutscene_antes;
