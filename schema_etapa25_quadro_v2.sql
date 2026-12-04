-- =====================================================================
-- OPEN RPG — ETAPA 25 (04/12/2026, Fase 3): quadro de investigação v2
--
-- Depende das etapas 7 (quadro), 20 e 22 (limites). Re-executável. Para desfazer: schema_etapa25_quadro_v2_desfazer.sql
-- O que entra (tudo opcional; papéis e fios antigos continuam iguais):
--   papéis: etiquetas, data no jogo (linha do tempo), nota privada (só o autor vê, nem o mestre),
--           revelar um papel escondido só para alguns jogadores (visivel_para)
--   fios:   estilo (reta, tracejada, pontilhada), cor e texto sobre o fio; agora dá para editar
--   histórico de descobertas: o banco anota quando um papel é revelado (a todos ou a alguém)
--           e quando aparece um papel novo à vista de todos. Ninguém grava nem apaga pela API.
-- =====================================================================

-- ---------- papéis ----------
alter table public.quadro_itens add column if not exists etiquetas text[] not null default '{}';
alter table public.quadro_itens add column if not exists quando date;
alter table public.quadro_itens add column if not exists privada boolean not null default false;
alter table public.quadro_itens add column if not exists visivel_para uuid[] not null default '{}';
do $$ begin
  alter table public.quadro_itens add constraint quadro_itens_v2_limites check (
    cardinality(etiquetas) <= 12 and length(array_to_string(etiquetas, ',')) <= 400
    and cardinality(visivel_para) <= 50 and not (privada and so_mestre));
exception when duplicate_object then null; end $$;

-- trava: autor e campanha não mudam; só mestre/admin escolhem para quem revelar;
-- papel privado não vira público pela mão de outro, e só o autor marca/desmarca "privada"
create or replace function public.quadro_itens_travas() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    new.autor := old.autor; new.campanha_id := old.campanha_id;
    if old.autor is distinct from (select auth.uid()) then new.privada := old.privada; end if;
    if not public.c_gerir(new.campanha_id) then new.visivel_para := old.visivel_para; end if;
  else
    if not public.c_gerir(new.campanha_id) then new.visivel_para := '{}'; end if;
  end if;
  -- etiquetas: sem espaços nas pontas, sem vazias, sem repetidas, no máximo 30 letras cada
  new.etiquetas := coalesce((select array_agg(e order by o) from (
      select distinct on (lower(btrim(x))) left(btrim(x), 30) e, o
      from unnest(new.etiquetas) with ordinality t(x, o) where btrim(x) <> ''
      order by lower(btrim(x)), o) z), '{}');
  -- só vale revelar para quem é da campanha
  new.visivel_para := coalesce((select array_agg(distinct u) from unnest(new.visivel_para) u
      where exists (select 1 from public.campanha_membros m where m.campanha_id = new.campanha_id and m.user_id = u)), '{}');
  if new.privada then new.so_mestre := false; new.visivel_para := '{}'; end if;
  return new;
end $$;
drop trigger if exists quadro_itens_travas on public.quadro_itens;
create trigger quadro_itens_travas before insert or update on public.quadro_itens
  for each row execute function public.quadro_itens_travas();

drop policy if exists quadro_itens_ver on public.quadro_itens;
create policy quadro_itens_ver on public.quadro_itens for select to authenticated
  using (public.c_membro(campanha_id) and (
    case when privada then autor = (select auth.uid())
         else (not so_mestre or autor = (select auth.uid()) or public.c_gerir(campanha_id)
               or (select auth.uid()) = any(visivel_para)) end));
drop policy if exists quadro_itens_editar on public.quadro_itens;
create policy quadro_itens_editar on public.quadro_itens for update to authenticated
  using (public.c_membro(campanha_id) and (autor = (select auth.uid()) or (public.c_gerir(campanha_id) and not privada)))
  with check (public.c_membro(campanha_id) and (not so_mestre or public.c_gerir(campanha_id)));
drop policy if exists quadro_itens_apagar on public.quadro_itens;
create policy quadro_itens_apagar on public.quadro_itens for delete to authenticated
  using (public.c_membro(campanha_id) and (autor = (select auth.uid()) or (public.c_gerir(campanha_id) and not privada)));

-- ---------- fios ----------
alter table public.quadro_ligacoes add column if not exists estilo text not null default 'reta';
alter table public.quadro_ligacoes add column if not exists cor text not null default 'vermelho';
alter table public.quadro_ligacoes add column if not exists rotulo text not null default '';
do $$ begin
  alter table public.quadro_ligacoes add constraint quadro_ligacoes_v2 check (
    estilo in ('reta', 'tracejada', 'pontilhada') and cor in ('vermelho', 'preto', 'azul', 'verde', 'amarelo')
    and length(rotulo) <= 80);
exception when duplicate_object then null; end $$;

create or replace function public.quadro_ligacoes_travas() returns trigger
language plpgsql set search_path = public as $$
begin
  new.autor := old.autor; new.campanha_id := old.campanha_id; new.de := old.de; new.para := old.para;
  return new;
end $$;
drop trigger if exists quadro_ligacoes_travas on public.quadro_ligacoes;
create trigger quadro_ligacoes_travas before update on public.quadro_ligacoes
  for each row execute function public.quadro_ligacoes_travas();

drop policy if exists quadro_lig_editar on public.quadro_ligacoes;
create policy quadro_lig_editar on public.quadro_ligacoes for update to authenticated
  using (public.c_membro(campanha_id) and (autor = (select auth.uid()) or public.c_gerir(campanha_id)))
  with check (public.c_membro(campanha_id));

-- ---------- histórico de descobertas ----------
create table if not exists public.quadro_descobertas (
  id          bigint generated always as identity primary key,
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  item_id     uuid references public.quadro_itens(id) on delete set null,
  tipo        text not null check (tipo in ('novo', 'revelado', 'revelado_para')),
  titulo      text not null default '',
  para        uuid[],                       -- null = todos da campanha
  user_id     uuid,
  quem        text not null default '',
  quando      timestamptz not null default now()
);
create index if not exists quadro_descobertas_camp_idx on public.quadro_descobertas(campanha_id, quando desc);
create index if not exists quadro_descobertas_item_idx on public.quadro_descobertas(item_id);

alter table public.quadro_descobertas enable row level security;
drop policy if exists quadro_descobertas_ver on public.quadro_descobertas;
create policy quadro_descobertas_ver on public.quadro_descobertas for select to authenticated
  using (public.c_membro(campanha_id) and (para is null or (select auth.uid()) = any(para) or public.c_gerir(campanha_id)));
grant select on public.quadro_descobertas to authenticated;
revoke all on public.quadro_descobertas from anon;
revoke insert, update, delete on public.quadro_descobertas from authenticated;

do $$ begin alter publication supabase_realtime add table public.quadro_descobertas;
exception when duplicate_object then null; when undefined_object then null; end $$;

create or replace function public.quadro_descoberta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text := ''; t text; novos uuid[];
begin
  if new.privada then return new; end if;
  t := coalesce(nullif(btrim(new.titulo), ''), case new.tipo when 'foto' then 'Foto' when 'documento' then 'Documento' else left(btrim(new.texto), 60) end, 'Papel');
  if u is not null then select coalesce(nome, '') into n from public.profiles where id = u; end if;
  if tg_op = 'INSERT' then
    if new.so_mestre then return new; end if;
    insert into public.quadro_descobertas(campanha_id, item_id, tipo, titulo, user_id, quem) values (new.campanha_id, new.id, 'novo', t, u, coalesce(n, ''));
  elsif old.so_mestre and not new.so_mestre then
    insert into public.quadro_descobertas(campanha_id, item_id, tipo, titulo, user_id, quem) values (new.campanha_id, new.id, 'revelado', t, u, coalesce(n, ''));
  elsif new.so_mestre then
    select coalesce(array_agg(x), '{}') into novos from unnest(new.visivel_para) x where not (x = any(old.visivel_para));
    if cardinality(novos) > 0 then
      insert into public.quadro_descobertas(campanha_id, item_id, tipo, titulo, para, user_id, quem) values (new.campanha_id, new.id, 'revelado_para', t, novos, u, coalesce(n, ''));
    end if;
  else
    return new;
  end if;
  -- guarda só as 500 mais novas por campanha
  delete from public.quadro_descobertas where campanha_id = new.campanha_id and id <= (
    select id from public.quadro_descobertas where campanha_id = new.campanha_id order by id desc offset 500 limit 1);
  return new;
end $$;
drop trigger if exists quadro_descoberta on public.quadro_itens;
create trigger quadro_descoberta after insert or update of so_mestre, visivel_para on public.quadro_itens
  for each row execute function public.quadro_descoberta();

-- funções novas no public nascem executáveis por anon (etapa 20): fecha
revoke execute on function public.quadro_descoberta() from public, anon, authenticated;
revoke execute on function public.quadro_ligacoes_travas() from public, anon, authenticated;
revoke execute on function public.quadro_itens_travas() from public, anon, authenticated;
