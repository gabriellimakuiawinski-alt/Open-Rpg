-- Etapa 34: a campanha manda na mesa dela, pastas dentro de pastas e uma mesa por campanha.
-- 1) O mestre da CAMPANHA passa a gerir tudo da mesa ligada a ela (biblioteca, pastas, cenas, mapas, tokens): pode_gerir inclui ele.
-- 2) pastas.pai_id: subpastas (até 5 níveis; a pasta-mãe tem de ser da mesma mesa e do mesmo tipo; sem ciclo).
-- 3) No máximo uma mesa por campanha (mesas sem campanha continuam livres).
-- Re-executável. Desfazer: schema_etapa34_campanha_mesa_desfazer.sql
create or replace function public.pode_gerir(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros where mesa_id = m and user_id = auth.uid() and papel in ('mestre', 'admin'))
      or exists (select 1 from public.mesas x join public.campanhas c on c.id = x.campanha_id where x.id = m and c.mestre_id = auth.uid());
$$;
alter table public.pastas add column if not exists pai_id uuid references public.pastas(id) on delete set null;
create index if not exists pastas_pai_idx on public.pastas (pai_id);
create or replace function public.pasta_pai_ok() returns trigger
language plpgsql set search_path = '' as $$
declare p record; n int := 0; atual uuid := new.pai_id;
begin
  if new.pai_id is null then return new; end if;
  if new.pai_id = new.id then raise exception 'Uma pasta não pode ficar dentro dela mesma.'; end if;
  select mesa_id, tipo into p from public.pastas where id = new.pai_id;
  if not found or p.mesa_id <> new.mesa_id or p.tipo <> new.tipo then
    raise exception 'A pasta-mãe tem de ser da mesma mesa e do mesmo tipo.';
  end if;
  while atual is not null loop
    n := n + 1;
    if n > 5 then raise exception 'No máximo 5 níveis de pastas.'; end if;
    if atual = new.id then raise exception 'Uma pasta não pode ficar dentro de uma pasta que está dentro dela.'; end if;
    select pai_id into atual from public.pastas where id = atual;
  end loop;
  return new;
end $$;
revoke all on function public.pasta_pai_ok() from public, anon, authenticated;
drop trigger if exists pasta_pai on public.pastas;
create trigger pasta_pai before insert or update of pai_id on public.pastas for each row execute function public.pasta_pai_ok();
create unique index if not exists mesas_uma_por_campanha on public.mesas (campanha_id) where campanha_id is not null;
