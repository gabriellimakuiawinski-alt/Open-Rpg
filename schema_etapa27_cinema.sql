-- =====================================================================
-- OPEN RPG — ETAPA 27 (04/12/2026, Fase 3): direção cinematográfica
--
-- Depende das etapas 16, 22 e 26. Re-executável. Para desfazer: schema_etapa27_cinema_desfazer.sql
-- mesa_cinematicas: sequências do mestre (texto, imagem, câmera, tremor, escurecer, som, esperar, mostrar cena).
--   Só o mestre da mesa lê e grava: os jogadores não veem a sequência antes de ela tocar.
-- mesas.cinema: a sequência que está tocando agora para todos ({id, nome, passos, em}).
--   Só o mestre grava; os jogadores leem pelo tempo real da mesa.
-- As imagens da sequência tocando ficam liberadas aos jogadores (arquivo_em_uso).
-- =====================================================================
create table if not exists public.mesa_cinematicas (
  id            uuid primary key default gen_random_uuid(),
  mesa_id       uuid not null references public.mesas(id) on delete cascade,
  nome          text not null default 'Sequência',
  passos        jsonb not null default '[]'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mesa_cinematicas_passos check (jsonb_typeof(passos) = 'array' and jsonb_array_length(passos) <= 40)
);
create index if not exists mesa_cinematicas_mesa_idx on public.mesa_cinematicas(mesa_id);

alter table public.mesa_cinematicas enable row level security;
drop policy if exists mesa_cinematicas_ver on public.mesa_cinematicas;
create policy mesa_cinematicas_ver on public.mesa_cinematicas for select to authenticated using (public.eh_mestre(mesa_id));
drop policy if exists mesa_cinematicas_criar on public.mesa_cinematicas;
create policy mesa_cinematicas_criar on public.mesa_cinematicas for insert to authenticated with check (public.eh_mestre(mesa_id));
drop policy if exists mesa_cinematicas_editar on public.mesa_cinematicas;
create policy mesa_cinematicas_editar on public.mesa_cinematicas for update to authenticated using (public.eh_mestre(mesa_id)) with check (public.eh_mestre(mesa_id));
drop policy if exists mesa_cinematicas_apagar on public.mesa_cinematicas;
create policy mesa_cinematicas_apagar on public.mesa_cinematicas for delete to authenticated using (public.eh_mestre(mesa_id));
revoke all on public.mesa_cinematicas from anon;
grant select, insert, update, delete on public.mesa_cinematicas to authenticated;

create or replace function public.mesa_cinematicas_travas() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.mesa_id := old.mesa_id; new.criado_em := old.criado_em; end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists mesa_cinematicas_travas on public.mesa_cinematicas;
create trigger mesa_cinematicas_travas before insert or update on public.mesa_cinematicas
  for each row execute function public.mesa_cinematicas_travas();
drop trigger if exists limite_tamanho on public.mesa_cinematicas;
create trigger limite_tamanho before insert or update on public.mesa_cinematicas for each row execute function public.limite_tamanho('nome', '300', 'passos', '60000');
drop trigger if exists limite_ritmo on public.mesa_cinematicas;
create trigger limite_ritmo before insert or update or delete on public.mesa_cinematicas for each row execute function public.limite_ritmo('300');

alter table public.mesas add column if not exists cinema jsonb not null default '{}'::jsonb;
do $$ begin
  alter table public.mesas add constraint mesas_cinema_limite check (
    jsonb_typeof(cinema) = 'object' and pg_column_size(cinema) <= 60000
    and coalesce(jsonb_array_length(case when jsonb_typeof(cinema->'passos') = 'array' then cinema->'passos' end), 0) <= 40);
exception when duplicate_object then null; end $$;

-- imagem liberada ao jogador também quando está na sequência que toca agora
create or replace function public.arquivo_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tokens t where (t.imagem_id = a or t.imagem_caido_id = a or a = any(t.alts)) and public.cena_visivel(t.cena_id) and (not t.oculto or public.pode_gerir(public.mesa_da_cena(t.cena_id))))
    or exists (select 1 from public.mapas_cena mc where mc.arquivo_id = a and public.cena_visivel(mc.cena_id))
    or exists (select 1 from public.cenas c, jsonb_array_elements(c.interiores) e where e->>'i' = a::text and public.cena_visivel(c.id))
    or exists (select 1 from public.mesas m
               cross join lateral jsonb_array_elements(case when jsonb_typeof(m.cinema->'passos') = 'array' then m.cinema->'passos' else '[]'::jsonb end) e
               where e->>'img' = a::text and public.eh_membro(m.id));
$$;
revoke execute on function public.arquivo_em_uso(uuid) from public, anon;
grant execute on function public.arquivo_em_uso(uuid) to authenticated;
revoke execute on function public.mesa_cinematicas_travas() from public, anon, authenticated;
