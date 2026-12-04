-- =====================================================================
-- OPEN RPG — ETAPA 26 (04/12/2026, Fase 3): ambientação da mesa
--
-- Depende das etapas 3b (música) e 22. Re-executável. Para desfazer: schema_etapa26_ambiente_desfazer.sql
-- mesas.ambiente guarda o clima, a hora do dia, os sons de ambiente (até 4, cada um com volume)
-- e os presets do mestre. Só o mestre da mesa grava (a política de editar mesas já é do mestre).
-- Os jogadores passam a poder ouvir os sons de ambiente que estão tocando (como a música).
-- =====================================================================
alter table public.mesas add column if not exists ambiente jsonb not null default '{}'::jsonb;
do $$ begin
  alter table public.mesas add constraint mesas_ambiente_limite check (
    jsonb_typeof(ambiente) = 'object' and pg_column_size(ambiente) <= 20000
    and coalesce(jsonb_array_length(case when jsonb_typeof(ambiente->'sons') = 'array' then ambiente->'sons' end), 0) <= 4);
exception when duplicate_object then null; end $$;

-- áudio liberado ao jogador: a música que está tocando e os sons de ambiente ligados
create or replace function public.musica_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mesas m
                 where m.musica_id = a and public.eh_membro(m.id))
      or exists (select 1 from public.mesas m
                 cross join lateral jsonb_array_elements(case when jsonb_typeof(m.ambiente->'sons') = 'array' then m.ambiente->'sons' else '[]'::jsonb end) e
                 where e->>'id' = a::text and public.eh_membro(m.id));
$$;
revoke execute on function public.musica_em_uso(uuid) from public, anon;
grant execute on function public.musica_em_uso(uuid) to authenticated;
