-- =====================================================================
-- OPEN RPG — ETAPA 29 (04/12/2026, Fase 4): áudio espacial
-- Depende da etapa 26. Re-executável. Para desfazer: schema_etapa29_audio_espacial_desfazer.sql
-- mesas.ambiente ganha "fontes": sons presos num ponto do mapa (até 12). O jogador pode baixar
-- o áudio de uma fonte enquanto ela existe (como a música e os sons de ambiente).
-- =====================================================================
alter table public.mesas drop constraint if exists mesas_ambiente_limite;
alter table public.mesas add constraint mesas_ambiente_limite check (
  jsonb_typeof(ambiente) = 'object' and pg_column_size(ambiente) <= 40000
  and coalesce(jsonb_array_length(case when jsonb_typeof(ambiente->'sons') = 'array' then ambiente->'sons' end), 0) <= 4
  and coalesce(jsonb_array_length(case when jsonb_typeof(ambiente->'fontes') = 'array' then ambiente->'fontes' end), 0) <= 12);

create or replace function public.musica_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mesas m
                 where m.musica_id = a and public.eh_membro(m.id))
      or exists (select 1 from public.mesas m
                 cross join lateral jsonb_array_elements(case when jsonb_typeof(m.ambiente->'sons') = 'array' then m.ambiente->'sons' else '[]'::jsonb end) e
                 where e->>'id' = a::text and public.eh_membro(m.id))
      or exists (select 1 from public.mesas m
                 cross join lateral jsonb_array_elements(case when jsonb_typeof(m.ambiente->'fontes') = 'array' then m.ambiente->'fontes' else '[]'::jsonb end) e
                 where e->>'som' = a::text and public.eh_membro(m.id));
$$;
revoke execute on function public.musica_em_uso(uuid) from public, anon;
grant execute on function public.musica_em_uso(uuid) to authenticated;
