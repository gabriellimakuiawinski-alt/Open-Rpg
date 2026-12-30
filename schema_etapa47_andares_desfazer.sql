-- Desfaz a etapa 47 (só emergência). Os andares continuam como cenas comuns.
create or replace function public.cenas_que_vejo() returns setof uuid
language sql stable security definer set search_path = public as $$
  select public.cenas_que_gerencio()
  union
  select s.id from public.membros b join public.mesas m on m.id = b.mesa_id join public.cenas s on s.id = m.cena_ativa and s.mesa_id = m.id
  where b.user_id = auth.uid();
$$;
create or replace function public.cena_visivel(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cenas s join public.mesas m on m.id = s.mesa_id
    where s.id = c and (public.pode_gerir(s.mesa_id)
                        or (public.eh_membro(s.mesa_id) and m.cena_ativa = s.id)));
$$;
drop policy if exists cenas_ver on public.cenas;
create policy cenas_ver on public.cenas for select to authenticated
  using (public.pode_gerir(mesa_id)
         or (public.eh_membro(mesa_id) and id = (select m.cena_ativa from public.mesas m where m.id = mesa_id)));
create or replace function public.mover_token(p_id uuid, p_x numeric, p_y numeric) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tokens; m public.mesas;
begin
  select * into t from public.tokens where id = p_id;
  if not found then raise exception 'Token não encontrado'; end if;
  select * into m from public.mesas where id = public.mesa_da_cena(t.cena_id);
  if not public.eh_membro(m.id) then raise exception 'Você não faz parte desta mesa'; end if;
  if not public.pode_gerir(m.id) then
    if m.cena_ativa is distinct from t.cena_id then raise exception 'Esta cena não está ativa'; end if;
    if t.oculto then raise exception 'Sem permissão'; end if;
    if t.travado then raise exception 'Token travado pelo mestre'; end if;
    if not m.jogadores_movem then raise exception 'O mestre travou o movimento dos jogadores'; end if;
  end if;
  update public.tokens set x = p_x, y = p_y where id = p_id;
end $$;
create or replace function public.token_antes_de_salvar() returns trigger
language plpgsql security definer set search_path = public as $$
declare m uuid; mm public.mesas;
begin
  if tg_op = 'INSERT' or auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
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
drop function if exists public.mudar_andar(uuid, uuid, numeric, numeric);
drop function if exists public.cenas_de_jogador();
drop index if exists public.cenas_andar_idx;
alter table public.cenas drop column if exists andar;
alter table public.mesas drop column if exists andares_modo;
