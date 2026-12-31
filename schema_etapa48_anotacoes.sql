-- =====================================================================
-- OPEN RPG — ETAPA 48 (31/12/2026): anotações do mestre em token, objeto ou local da mesa
-- Depende das etapas 22 e 47. Re-executável. Para desfazer: schema_etapa48_anotacoes_desfazer.sql (APAGA as anotações)
-- Só o mestre da mesa lê e grava (nem o admin). Uma anotação é de um token (token_id) OU de um local (cena_id + x,y,w,h em pixels do mapa).
-- token_id não tem chave estrangeira de propósito: desfazer um "Excluir" devolve o token com o mesmo id, e a anotação continua lá;
-- e o token leva a anotação junto quando muda de cena ou de andar.
-- =====================================================================
create table if not exists public.mesa_anotacoes (
  id uuid primary key default gen_random_uuid(),
  mesa_id uuid not null references public.mesas(id) on delete cascade,
  cena_id uuid references public.cenas(id) on delete cascade,
  token_id uuid,
  x numeric, y numeric, w numeric, h numeric,
  titulo text not null default '',
  texto text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mesa_anotacoes_alvo check (
    (token_id is not null and cena_id is null and x is null and y is null and w is null and h is null)
    or (token_id is null and cena_id is not null and x is not null and y is not null and w is not null and h is not null and w > 0 and h > 0)),
  constraint mesa_anotacoes_token_unico unique (mesa_id, token_id)
);
create index if not exists mesa_anotacoes_cena_idx on public.mesa_anotacoes (cena_id) where cena_id is not null;

alter table public.mesa_anotacoes enable row level security;
revoke all on public.mesa_anotacoes from anon;
grant select, insert, update, delete on public.mesa_anotacoes to authenticated;
drop policy if exists mesa_anotacoes_ver on public.mesa_anotacoes;
create policy mesa_anotacoes_ver on public.mesa_anotacoes for select to authenticated using (public.eh_mestre(mesa_id));
drop policy if exists mesa_anotacoes_criar on public.mesa_anotacoes;
create policy mesa_anotacoes_criar on public.mesa_anotacoes for insert to authenticated with check (public.eh_mestre(mesa_id));
drop policy if exists mesa_anotacoes_editar on public.mesa_anotacoes;
create policy mesa_anotacoes_editar on public.mesa_anotacoes for update to authenticated using (public.eh_mestre(mesa_id)) with check (public.eh_mestre(mesa_id));
drop policy if exists mesa_anotacoes_apagar on public.mesa_anotacoes;
create policy mesa_anotacoes_apagar on public.mesa_anotacoes for delete to authenticated using (public.eh_mestre(mesa_id));

-- a cena ou o token tem de ser da mesma mesa; a anotação não troca de mesa
create or replace function public.mesa_anotacoes_travas() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.mesa_id is distinct from old.mesa_id then raise exception 'A anotação não muda de mesa'; end if;
  if new.cena_id is not null and (tg_op = 'INSERT' or new.cena_id is distinct from old.cena_id)
     and not exists (select 1 from public.cenas c where c.id = new.cena_id and c.mesa_id = new.mesa_id) then
    raise exception 'Esta cena não é desta mesa'; end if;
  if new.token_id is not null and (tg_op = 'INSERT' or new.token_id is distinct from old.token_id)
     and not exists (select 1 from public.tokens t join public.cenas c on c.id = t.cena_id where t.id = new.token_id and c.mesa_id = new.mesa_id) then
    raise exception 'Este token não é desta mesa'; end if;
  new.atualizado_em := now();
  return new;
end $$;
revoke execute on function public.mesa_anotacoes_travas() from public, anon, authenticated;
drop trigger if exists mesa_anotacoes_travas on public.mesa_anotacoes;
create trigger mesa_anotacoes_travas before insert or update on public.mesa_anotacoes for each row execute function public.mesa_anotacoes_travas();
drop trigger if exists limite_tamanho on public.mesa_anotacoes;
create trigger limite_tamanho before insert or update on public.mesa_anotacoes for each row execute function public.limite_tamanho('titulo', '300', 'texto', '40000');
drop trigger if exists limite_ritmo on public.mesa_anotacoes;
create trigger limite_ritmo before insert or update or delete on public.mesa_anotacoes for each row execute function public.limite_ritmo('600');

do $$ begin
  alter publication supabase_realtime add table public.mesa_anotacoes;
exception when duplicate_object then null; when undefined_object then null; end $$;
