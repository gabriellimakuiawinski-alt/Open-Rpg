-- Desfaz a etapa 29 (volta à etapa 26). As fontes guardadas em mesas.ambiente são apagadas.
update public.mesas set ambiente = ambiente - 'fontes' where ambiente ? 'fontes';
alter table public.mesas drop constraint if exists mesas_ambiente_limite;
alter table public.mesas add constraint mesas_ambiente_limite check (
  jsonb_typeof(ambiente) = 'object' and pg_column_size(ambiente) <= 20000
  and coalesce(jsonb_array_length(case when jsonb_typeof(ambiente->'sons') = 'array' then ambiente->'sons' end), 0) <= 4);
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
