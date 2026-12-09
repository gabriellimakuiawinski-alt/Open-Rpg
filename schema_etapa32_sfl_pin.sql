-- Etapa 32 (08/12/2026): PIN para usar o sistema Search For Light.
-- Só quem souber o PIN cria uma campanha SFL ou troca uma campanha para o SFL.
-- O PIN não fica no repositório: o banco guarda só o hash (sha256 com sal). Quem define é o dono do banco:
--   select public.sfl_pin_definir('<pin>');   (no SQL Editor do Supabase; não fica gravado em lugar nenhum)
-- Sem PIN definido, o SFL fica livre (como antes). Errar 5 vezes trava a conta por 15 minutos.
-- Campanhas SFL que já existem continuam como estão.
-- Re-executável. Para desfazer: schema_etapa32_sfl_pin_desfazer.sql

create table if not exists public.sfl_pin (
  id   int primary key default 1 check (id = 1),
  sal  text not null,
  hash text not null
);
alter table public.sfl_pin enable row level security;
revoke all on public.sfl_pin from public, anon, authenticated;

create table if not exists public.sfl_pin_erros (
  user_id uuid primary key,
  n       int not null default 0,
  desde   timestamptz not null default now()
);
alter table public.sfl_pin_erros enable row level security;
revoke all on public.sfl_pin_erros from public, anon, authenticated;

-- define (ou troca) o PIN; só o dono do banco roda (SQL Editor)
create or replace function public.sfl_pin_definir(p text) returns void
language plpgsql security definer set search_path = '' as $$
declare s text := md5(gen_random_uuid()::text || clock_timestamp()::text);
begin
  if p is null or length(p) < 4 or length(p) > 40 then raise exception 'PIN entre 4 e 40 caracteres.'; end if;
  insert into public.sfl_pin(id, sal, hash) values (1, s, encode(sha256(convert_to(s || p, 'UTF8')), 'hex'))
    on conflict (id) do update set sal = excluded.sal, hash = excluded.hash;
end $$;

drop function if exists public.criar_campanha_sfl(uuid, text, text);
drop function if exists public.campanha_para_sfl(uuid, text);
drop function if exists public.sfl_pin_confere(text);

-- confere o PIN (com limite de tentativas). Devolve '' se estiver certo ou a mensagem de erro.
-- Não levanta erro no PIN errado: assim a tentativa errada fica gravada (um erro desfaria a contagem).
create or replace function public.sfl_pin_confere(p text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.sfl_pin; e public.sfl_pin_erros; u uuid := auth.uid();
begin
  if u is null then return 'Entre na sua conta.'; end if;
  select * into r from public.sfl_pin where id = 1;
  if not found then return ''; end if;
  select * into e from public.sfl_pin_erros where user_id = u;
  if found and e.desde < now() - interval '15 minutes' then delete from public.sfl_pin_erros where user_id = u; e := null; end if;
  if coalesce(e.n, 0) >= 5 then return 'PIN errado muitas vezes. Espere 15 minutos.'; end if;
  if p is null or encode(sha256(convert_to(r.sal || p, 'UTF8')), 'hex') <> r.hash then
    insert into public.sfl_pin_erros as x (user_id, n, desde) values (u, 1, now())
      on conflict (user_id) do update set n = x.n + 1;
    return 'PIN do Search For Light errado.';
  end if;
  delete from public.sfl_pin_erros where user_id = u;
  return '';
end $$;

-- cria uma campanha SFL (precisa do PIN). Devolve {"id": ...} ou {"erro": "..."}
create or replace function public.criar_campanha_sfl(p_id uuid, p_nome text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m text;
begin
  m := public.sfl_pin_confere(p_pin);
  if m <> '' then return jsonb_build_object('erro', m); end if;
  if p_nome is null or length(trim(p_nome)) = 0 then return jsonb_build_object('erro', 'Dê um nome à campanha.'); end if;
  perform set_config('openrpg.sfl_pin', '1', true);
  insert into public.campanhas(id, nome, mestre_id, sistema, config)
    values (coalesce(p_id, gen_random_uuid()), left(trim(p_nome), 300), u, 'sfl', '{"moeda":"€","catalogoLivre":true}'::jsonb)
    returning id into p_id;
  perform set_config('openrpg.sfl_pin', '', true);
  return jsonb_build_object('id', p_id);
end $$;

-- troca uma campanha minha para o SFL (precisa do PIN). Devolve {"ok": true} ou {"erro": "..."}
create or replace function public.campanha_para_sfl(p_camp uuid, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m text;
begin
  if not public.c_mestre(p_camp) then return jsonb_build_object('erro', 'Só o mestre da campanha troca o sistema.'); end if;
  m := public.sfl_pin_confere(p_pin);
  if m <> '' then return jsonb_build_object('erro', m); end if;
  perform set_config('openrpg.sfl_pin', '1', true);
  update public.campanhas set sistema = 'sfl' where id = p_camp;
  perform set_config('openrpg.sfl_pin', '', true);
  return jsonb_build_object('ok', true);
end $$;

-- trava: campanha vira SFL só pelas duas funções acima (quando há PIN definido)
create or replace function public.sfl_pin_trava() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.sistema = 'sfl' and (tg_op = 'INSERT' or old.sistema is distinct from 'sfl')
     and auth.uid() is not null and coalesce(current_setting('openrpg.sfl_pin', true), '') <> '1'
     and exists (select 1 from public.sfl_pin) then
    raise exception using errcode = 'P0001', message = 'Para usar o Search For Light, digite o PIN.';
  end if;
  return new;
end $$;
drop trigger if exists sfl_pin_trava on public.campanhas;
create trigger sfl_pin_trava before insert or update on public.campanhas for each row execute function public.sfl_pin_trava();

-- o site pergunta se precisa de PIN (sem revelar nada além disso)
create or replace function public.sfl_tem_pin() returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.sfl_pin) $$;

revoke all on function public.sfl_pin_definir(text) from public, anon, authenticated;
revoke all on function public.sfl_pin_confere(text) from public, anon, authenticated;
revoke all on function public.sfl_pin_trava() from public, anon, authenticated;
revoke all on function public.criar_campanha_sfl(uuid, text, text) from public, anon;
revoke all on function public.campanha_para_sfl(uuid, text) from public, anon;
revoke all on function public.sfl_tem_pin() from public, anon;
grant execute on function public.criar_campanha_sfl(uuid, text, text) to authenticated;
grant execute on function public.campanha_para_sfl(uuid, text) to authenticated;
grant execute on function public.sfl_tem_pin() to authenticated;
