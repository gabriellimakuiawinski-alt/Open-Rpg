-- =====================================================================
-- OPEN RPG — ETAPA 42 (21/12/2026): cutscenes (vídeo na tela de todos)
--
-- Depende das etapas 2 e 22. Re-executável. Para desfazer: schema_etapa42_cutscene_desfazer.sql
-- mesa_videos: os vídeos do mestre. Cada vídeo é guardado em pedaços no bucket privado mesa-videos
--   (<mesa>/<video>/<n>), porque o plano grátis aceita no máximo 50 MB por arquivo.
-- mesas.cutscene: o que está sendo exibido ({v, id, n, partes, tam, dur, estado, inicio, pos, seq}).
--   O jogador não lista os vídeos e só baixa o que está sendo exibido agora.
-- agora_ms(): relógio do servidor, para todos os aparelhos darem play no mesmo instante.
-- =====================================================================
create table if not exists public.mesa_videos (
  id        uuid primary key default gen_random_uuid(),
  mesa_id   uuid not null references public.mesas(id) on delete cascade,
  nome      text not null default 'Vídeo',
  partes    int not null check (partes between 1 and 40),
  tamanho   bigint not null check (tamanho between 1 and 209715200),
  duracao   real not null default 0,
  pronto    boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists mesa_videos_mesa_idx on public.mesa_videos(mesa_id);
alter table public.mesa_videos enable row level security;
drop policy if exists mesa_videos_mestre on public.mesa_videos;
create policy mesa_videos_mestre on public.mesa_videos for all to authenticated
  using (public.eh_mestre(mesa_id)) with check (public.eh_mestre(mesa_id));
revoke all on public.mesa_videos from anon;
grant select, insert, update, delete on public.mesa_videos to authenticated;
drop trigger if exists limite_tamanho on public.mesa_videos;
create trigger limite_tamanho before insert or update on public.mesa_videos for each row execute function public.limite_tamanho('nome', '300');
drop trigger if exists limite_ritmo on public.mesa_videos;
create trigger limite_ritmo before insert or update or delete on public.mesa_videos for each row execute function public.limite_ritmo('60');

alter table public.mesas add column if not exists cutscene jsonb not null default '{}'::jsonb;
do $$ begin
  alter table public.mesas add constraint mesas_cutscene_limite check (jsonb_typeof(cutscene) = 'object' and pg_column_size(cutscene) <= 2000);
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mesa-videos', 'mesa-videos', false, 10485760, array['video/mp4'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mesa_videos_ler on storage.objects;
create policy mesa_videos_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-videos' and exists (
    select 1 from public.mesas m where m.id::text = split_part(name, '/', 1)
      and (public.eh_mestre(m.id) or (public.eh_membro(m.id) and m.cutscene ->> 'v' = split_part(name, '/', 2)))));
drop policy if exists mesa_videos_enviar on storage.objects;
create policy mesa_videos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'mesa-videos' and exists (
    select 1 from public.mesa_videos v where v.mesa_id::text = split_part(name, '/', 1)
      and v.id::text = split_part(name, '/', 2) and public.eh_mestre(v.mesa_id)));
drop policy if exists mesa_videos_apagar on storage.objects;
create policy mesa_videos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'mesa-videos' and exists (
    select 1 from public.mesas m where m.id::text = split_part(name, '/', 1) and public.eh_mestre(m.id)));

create or replace function public.agora_ms() returns bigint
language sql volatile set search_path = '' as $$
  select (extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;
revoke execute on function public.agora_ms() from public, anon;
grant execute on function public.agora_ms() to authenticated;
