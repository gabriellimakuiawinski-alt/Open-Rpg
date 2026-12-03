-- Etapa 24 (03/12/2026, Fase 2): histórico das alterações relevantes da mesa.
-- O próprio banco anota (gatilhos), então ninguém consegue apagar nem inventar entradas pela API:
--   mostrou uma cena aos jogadores · criou/apagou cena · pôs/tirou token · revelou/escondeu token
--   · alguém entrou/saiu da mesa · enviou arquivo.
-- O que o jogador não deve saber (cenas ainda não mostradas, tokens escondidos, mapas e áudios do mestre)
-- fica com so_gerir = true: só mestre/admin veem.
-- Movimento de token não entra (seria demais). Guarda as últimas 500 entradas por mesa.
-- Re-executável. Para desfazer: schema_etapa24_historico_desfazer.sql

create table if not exists public.mesa_historico (
  id       bigint generated always as identity primary key,
  mesa_id  uuid not null references public.mesas(id) on delete cascade,
  user_id  uuid,
  quem     text not null default '',
  texto    text not null,
  so_gerir boolean not null default false,
  quando   timestamptz not null default now()
);
create index if not exists mesa_historico_mesa_idx on public.mesa_historico(mesa_id, quando desc);

alter table public.mesa_historico enable row level security;
drop policy if exists mesa_historico_ver on public.mesa_historico;
create policy mesa_historico_ver on public.mesa_historico for select to authenticated
  using (public.eh_membro(mesa_id) and (not so_gerir or public.pode_gerir(mesa_id)));
-- sem política de escrita: só os gatilhos (security definer) gravam
grant select on public.mesa_historico to authenticated;
revoke all on public.mesa_historico from anon;
revoke insert, update, delete on public.mesa_historico from authenticated;

do $$ begin alter publication supabase_realtime add table public.mesa_historico;
exception when duplicate_object then null; end $$;

-- anota uma entrada (nome de quem fez vem do perfil) e mantém só as 500 mais novas
create or replace function public.historico_anota(m uuid, t text, so boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text;
begin
  -- mesa sendo apagada (ou cena apagada levando os tokens junto): não anota
  if m is null or not exists (select 1 from public.mesas where id = m) then return; end if;
  if u is not null then select nome into n from public.profiles where id = u; end if;
  insert into public.mesa_historico(mesa_id, user_id, quem, texto, so_gerir)
    values (m, u, coalesce(left(n, 60), ''), left(t, 300), coalesce(so, false));
  delete from public.mesa_historico h where h.mesa_id = m and h.id <= (
    select id from public.mesa_historico where mesa_id = m order by id desc offset 500 limit 1);
end $$;

create or replace function public.historico_gatilho() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m uuid; nm text;
begin
  if tg_table_name = 'mesas' then
    if new.cena_ativa is distinct from old.cena_ativa and new.cena_ativa is not null then
      select nome into nm from public.cenas where id = new.cena_ativa;
      perform public.historico_anota(new.id, 'mostrou a cena "' || coalesce(nm, '') || '" aos jogadores', false);
    end if;
  elsif tg_table_name = 'cenas' then
    if tg_op = 'INSERT' then perform public.historico_anota(new.mesa_id, 'criou a cena "' || new.nome || '"', true);
    elsif tg_op = 'DELETE' then perform public.historico_anota(old.mesa_id, 'apagou a cena "' || old.nome || '"', true);
    elsif new.nome is distinct from old.nome then perform public.historico_anota(new.mesa_id, 'renomeou a cena "' || old.nome || '" para "' || new.nome || '"', true);
    end if;
  elsif tg_table_name = 'tokens' then
    m := public.mesa_da_cena(coalesce(new.cena_id, old.cena_id));
    if tg_op = 'INSERT' then perform public.historico_anota(m, 'pôs o token "' || new.nome || '"', new.oculto);
    elsif tg_op = 'DELETE' then perform public.historico_anota(m, 'tirou o token "' || old.nome || '"', old.oculto); -- cena apagada: m é null
    elsif new.oculto is distinct from old.oculto then
      if new.oculto then perform public.historico_anota(m, 'escondeu o token "' || new.nome || '"', true);
      else perform public.historico_anota(m, 'revelou o token "' || new.nome || '"', false); end if;
    end if;
  elsif tg_table_name = 'membros' then
    if tg_op = 'INSERT' then
      select nome into nm from public.profiles where id = new.user_id;
      perform public.historico_anota(new.mesa_id, coalesce(nm, 'alguém') || ' entrou na mesa', false);
    elsif tg_op = 'DELETE' then
      select nome into nm from public.profiles where id = old.user_id;
      perform public.historico_anota(old.mesa_id, coalesce(nm, 'alguém') || ' saiu da mesa', false);
    end if;
  elsif tg_table_name = 'arquivos' and tg_op = 'INSERT' then
    perform public.historico_anota(new.mesa_id, 'enviou o arquivo "' || new.nome || '"', new.tipo in ('mapa', 'aud'));
  end if;
  return null;
end $$;

revoke all on function public.historico_anota(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.historico_gatilho() from public, anon, authenticated;

drop trigger if exists historico on public.mesas;
create trigger historico after update of cena_ativa on public.mesas for each row execute function public.historico_gatilho();
drop trigger if exists historico on public.cenas;
create trigger historico after insert or delete or update of nome on public.cenas for each row execute function public.historico_gatilho();
drop trigger if exists historico on public.tokens;
create trigger historico after insert or delete or update of oculto on public.tokens for each row execute function public.historico_gatilho();
drop trigger if exists historico on public.membros;
create trigger historico after insert or delete on public.membros for each row execute function public.historico_gatilho();
drop trigger if exists historico on public.arquivos;
create trigger historico after insert on public.arquivos for each row execute function public.historico_gatilho();
