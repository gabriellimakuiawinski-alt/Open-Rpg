-- Desfaz a etapa 34: pode_gerir volta a considerar só os membros da mesa; some pai_id (as subpastas viram pastas soltas: o aninhamento se perde).
create or replace function public.pode_gerir(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros
                 where mesa_id = m and user_id = auth.uid() and papel in ('mestre', 'admin'));
$$;
drop index if exists public.mesas_uma_por_campanha;
drop trigger if exists pasta_pai on public.pastas;
drop function if exists public.pasta_pai_ok();
drop index if exists public.pastas_pai_idx;
alter table public.pastas drop column if exists pai_id;
