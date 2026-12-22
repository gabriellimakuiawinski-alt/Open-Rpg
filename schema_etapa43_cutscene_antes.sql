-- =====================================================================
-- OPEN RPG — ETAPA 43 (22/12/2026): cutscenes baixadas antes da hora
--
-- Depende da etapa 42. Re-executável. Para desfazer: schema_etapa43_cutscene_antes_desfazer.sql
-- mesas.cutscene_antes: até 5 vídeos ({v, partes, tam}) que os aparelhos baixam ao abrir a mesa.
--   Só o mestre grava. O jogador passa a poder baixar os vídeos marcados (além do que está sendo exibido),
--   mas continua sem listar os vídeos nem ver os nomes.
-- =====================================================================
alter table public.mesas add column if not exists cutscene_antes jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.mesas add constraint mesas_cutscene_antes_limite check (
    case when jsonb_typeof(cutscene_antes) = 'array' then jsonb_array_length(cutscene_antes) <= 5 and pg_column_size(cutscene_antes) <= 2000 else false end);
exception when duplicate_object then null; end $$;

drop policy if exists mesa_videos_ler on storage.objects;
create policy mesa_videos_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-videos' and exists (
    select 1 from public.mesas m where m.id::text = split_part(name, '/', 1)
      and (public.eh_mestre(m.id) or (public.eh_membro(m.id) and (
        m.cutscene ->> 'v' = split_part(name, '/', 2)
        or m.cutscene_antes @> jsonb_build_array(jsonb_build_object('v', split_part(name, '/', 2))))))));
