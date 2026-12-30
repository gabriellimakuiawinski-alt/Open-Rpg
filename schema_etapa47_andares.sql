-- =====================================================================
-- OPEN RPG — ETAPA 47 (30/12/2026): andares na mesa
-- Depende da etapa 46. Re-executável. Para desfazer: schema_etapa47_andares_desfazer.sql
-- Cada andar é uma cena. cenas.andar = {g: grupo, gn: nome do lugar, p: nº do prédio, pn: nome do prédio, n: andar,
--   t: título, lig: [{t: sobe|desce|ponte, para: cena, x,y,w,h: onde pisar, px,py: onde chega}]}
-- mesas.andares_modo: 'junto' = todos veem a cena ativa; 'cada' = o jogador vê o(s) andar(es) do(s) personagem(ns) dele,
--   desde que a cena ativa seja do mesmo grupo. Sem personagem no grupo, vê a cena ativa.
-- =====================================================================
alter table public.cenas add column if not exists andar jsonb;
do $$ begin
  alter table public.cenas add constraint cenas_andar_ok check (andar is null or (jsonb_typeof(andar) = 'object' and length(andar::text) <= 20000));
exception when duplicate_object then null; end $$;
create index if not exists cenas_andar_idx on public.cenas (mesa_id, (andar->>'g')) where andar is not null;
alter table public.mesas add column if not exists andares_modo text not null default 'junto';
do $$ begin
  alter table public.mesas add constraint mesas_andares_modo_ok check (andares_modo in ('junto', 'cada'));
exception when duplicate_object then null; end $$;

-- cenas que a pessoa vê como jogador
create or replace function public.cenas_de_jogador() returns setof uuid
language sql stable security definer set search_path = public as $$
  with m as (
    select x.id, x.cena_ativa, a.andar->>'g' as g
    from public.membros b join public.mesas x on x.id = b.mesa_id
    left join public.cenas a on a.id = x.cena_ativa and a.mesa_id = x.id and x.andares_modo = 'cada'
    where b.user_id = auth.uid() and x.cena_ativa is not null),
  minhas as (
    select distinct m.id as mesa, s.id as cena
    from m join public.cenas s on s.mesa_id = m.id and s.andar->>'g' = m.g
    join public.tokens t on t.cena_id = s.id and not t.oculto
    join public.personagens p on p.id = t.personagem_id and p.user_id = auth.uid() and not p.npc
    where m.g is not null)
  select cena from minhas
  union
  select s.id from m join public.cenas s on s.id = m.cena_ativa and s.mesa_id = m.id
  where not exists (select 1 from minhas where minhas.mesa = m.id);
$$;
revoke execute on function public.cenas_de_jogador() from public, anon;
grant execute on function public.cenas_de_jogador() to authenticated;

create or replace function public.cenas_que_vejo() returns setof uuid
language sql stable security definer set search_path = public as $$
  select public.cenas_que_gerencio()
  union
  select public.cenas_de_jogador();
$$;
revoke execute on function public.cenas_que_vejo() from public, anon;
grant execute on function public.cenas_que_vejo() to authenticated;

create or replace function public.cena_visivel(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.cenas s where s.id = c and public.pode_gerir(s.mesa_id))
      or c in (select public.cenas_de_jogador());
$$;

drop policy if exists cenas_ver on public.cenas;
create policy cenas_ver on public.cenas for select to authenticated
  using (mesa_id in (select public.mesas_que_gerencio()) or id in (select public.cenas_de_jogador()));

-- mover: igual à etapa 2, mas a cena não precisa ser a ativa; basta o jogador estar vendo
create or replace function public.mover_token(p_id uuid, p_x numeric, p_y numeric) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tokens; m public.mesas;
begin
  select * into t from public.tokens where id = p_id;
  if not found then raise exception 'Token não encontrado'; end if;
  select * into m from public.mesas where id = public.mesa_da_cena(t.cena_id);
  if not public.eh_membro(m.id) then raise exception 'Você não faz parte desta mesa'; end if;
  if not public.pode_gerir(m.id) then
    if not public.cena_visivel(t.cena_id) then raise exception 'Esta cena não está ativa'; end if;
    if t.oculto then raise exception 'Sem permissão'; end if;
    if t.travado then raise exception 'Token travado pelo mestre'; end if;
    if not m.jogadores_movem then raise exception 'O mestre travou o movimento dos jogadores'; end if;
  end if;
  update public.tokens set x = p_x, y = p_y where id = p_id;
end $$;

-- Token: quem não é mestre/admin não destrava, não esconde e não move token travado.
-- Trocar de cena só por mudar_andar(), que já conferiu tudo.
create or replace function public.token_antes_de_salvar() returns trigger
language plpgsql security definer set search_path = public as $$
declare m uuid; mm public.mesas;
begin
  if tg_op = 'INSERT' or auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
  if current_setting('openrpg.andar', true) = old.id::text || new.cena_id::text then return new; end if;
  m := public.mesa_da_cena(old.cena_id);
  if public.pode_gerir(m) then return new; end if;
  if new.cena_id is distinct from old.cena_id or new.travado is distinct from old.travado
     or new.oculto is distinct from old.oculto or new.criado_por is distinct from old.criado_por
     or new.personagem_id is distinct from old.personagem_id then
    raise exception 'Só o mestre ou o admin pode mudar isso';
  end if;
  if new.x is distinct from old.x or new.y is distinct from old.y then
    select * into mm from public.mesas where id = m;
    if old.travado then raise exception 'Token travado pelo mestre'; end if;
    if not mm.jogadores_movem then raise exception 'O mestre travou o movimento dos jogadores'; end if;
  end if;
  return new;
end $$;

-- Mudar um token de andar. Mestre/admin: qualquer cena da mesma mesa (traz o grupo da rua para dentro), em qualquer ponto (p_x, p_y = canto do token).
-- Jogador: só o próprio personagem, pisando numa escada ou ponte que leve para lá, no modo 'cada'; chega no fim da ligação.
create or replace function public.mudar_andar(p_token uuid, p_cena uuid, p_x numeric default null, p_y numeric default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t public.tokens; de public.cenas; pa public.cenas; m public.mesas; l jsonb; g numeric; cx numeric; cy numeric; nx numeric; ny numeric;
begin
  select * into t from public.tokens where id = p_token for update;
  if not found then raise exception 'Token não encontrado'; end if;
  select * into de from public.cenas where id = t.cena_id;
  select * into m from public.mesas where id = de.mesa_id;
  if not public.eh_membro(m.id) and not public.pode_gerir(m.id) then raise exception 'Você não faz parte desta mesa'; end if;
  select * into pa from public.cenas where id = p_cena;
  if pa.id is null or pa.mesa_id <> de.mesa_id or pa.id = de.id
     or (not public.pode_gerir(m.id) and (de.andar->>'g' is null or pa.andar->>'g' is distinct from de.andar->>'g')) then
    raise exception 'Este andar não faz parte do mesmo lugar';
  end if;
  g := de.grade_px; cx := t.x + g * t.tam / 2; cy := t.y + g * t.tam / 2;
  select e into l from jsonb_array_elements(case when jsonb_typeof(de.andar->'lig') = 'array' then de.andar->'lig' else '[]'::jsonb end) e
    where e->>'para' = p_cena::text
      and cx between (e->>'x')::numeric - g/2 and (e->>'x')::numeric + (e->>'w')::numeric + g/2
      and cy between (e->>'y')::numeric - g/2 and (e->>'y')::numeric + (e->>'h')::numeric + g/2
    limit 1;
  if not public.pode_gerir(m.id) then
    if m.andares_modo <> 'cada' then raise exception 'O mestre está mostrando o mesmo andar para todos'; end if;
    if t.oculto or not public.cena_visivel(de.id)
       or not exists (select 1 from public.personagens p where p.id = t.personagem_id and p.user_id = auth.uid() and not p.npc) then
      raise exception 'Só o seu personagem pode mudar de andar'; end if;
    if t.travado then raise exception 'Token travado pelo mestre'; end if;
    if not m.jogadores_movem then raise exception 'O mestre travou o movimento dos jogadores'; end if;
    if l is null then raise exception 'Chegue perto da escada ou da ponte primeiro'; end if;
    p_x := null; p_y := null;
  end if;
  nx := coalesce(p_x, (l->>'px')::numeric - pa.grade_px * t.tam / 2, t.x);
  ny := coalesce(p_y, (l->>'py')::numeric - pa.grade_px * t.tam / 2, t.y);
  perform set_config('openrpg.andar', t.id::text || pa.id::text, true);
  update public.tokens set cena_id = pa.id, x = round(nx, 2), y = round(ny, 2) where id = t.id;
  perform set_config('openrpg.andar', '', true);
  -- quem está vendo cada um dos dois andares relê os tokens
  update public.cenas set versao = versao + 1 where id in (de.id, pa.id);
  return jsonb_build_object('cena', pa.id, 'x', round(nx, 2), 'y', round(ny, 2));
end $$;
revoke execute on function public.mudar_andar(uuid, uuid, numeric, numeric) from public, anon;
grant execute on function public.mudar_andar(uuid, uuid, numeric, numeric) to authenticated;
