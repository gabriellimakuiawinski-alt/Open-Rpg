-- Desfaz a etapa 27 (direção cinematográfica). APAGA as sequências guardadas.
create or replace function public.arquivo_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tokens t where (t.imagem_id = a or t.imagem_caido_id = a or a = any(t.alts)) and public.cena_visivel(t.cena_id) and (not t.oculto or public.pode_gerir(public.mesa_da_cena(t.cena_id))))
    or exists (select 1 from public.mapas_cena mc where mc.arquivo_id = a and public.cena_visivel(mc.cena_id))
    or exists (select 1 from public.cenas c, jsonb_array_elements(c.interiores) e where e->>'i' = a::text and public.cena_visivel(c.id));
$$;
revoke execute on function public.arquivo_em_uso(uuid) from public, anon;
grant execute on function public.arquivo_em_uso(uuid) to authenticated;
alter table public.mesas drop constraint if exists mesas_cinema_limite;
alter table public.mesas drop column if exists cinema;
drop table if exists public.mesa_cinematicas;
drop function if exists public.mesa_cinematicas_travas();
