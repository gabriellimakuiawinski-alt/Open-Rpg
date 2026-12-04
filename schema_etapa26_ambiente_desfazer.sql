-- Desfaz a etapa 26 (ambientação). Apaga o clima, os sons de ambiente e os presets guardados nas mesas.
create or replace function public.musica_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mesas m
                 where m.musica_id = a and public.eh_membro(m.id));
$$;
revoke execute on function public.musica_em_uso(uuid) from public, anon;
grant execute on function public.musica_em_uso(uuid) to authenticated;
alter table public.mesas drop constraint if exists mesas_ambiente_limite;
alter table public.mesas drop column if exists ambiente;
