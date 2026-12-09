-- Etapa 31 (08/12/2026): ações do Search For Light na mesa (livro V1.2).
-- Uma ação é um ataque, um poder, uma cura, um pedido de teste do mestre ou a janela da Infecção 10.
-- Quem ataca cria a ação; quem é atacado (o dono da ficha) ou o mestre responde com a reação e os efeitos.
-- Os efeitos (PV, Fôlego, Medo, Infecção, condições, arma quebrada, munição) são gravados pelo banco,
-- na mesma transação que fecha a ação: dois cliques ou dois aparelhos não aplicam a mesma ação duas vezes,
-- e a ficha muda só nos campos do efeito (uma cópia antiga da ficha não apaga o dano).
-- Também: segredo e última lembrança só para o dono e o mestre (sfl_privado) e travas do mestre na ficha (sfl_travas).
-- Re-executável. Para desfazer: schema_etapa31_sfl_acoes_desfazer.sql

create table if not exists public.sfl_acoes (
  id             uuid primary key default gen_random_uuid(),
  campanha_id    uuid not null references public.campanhas(id) on delete cascade,
  mesa_id        uuid references public.mesas(id) on delete set null,
  autor          uuid not null default auth.uid(),
  tipo           text not null check (tipo in ('ataque', 'poder', 'cura', 'teste', 'transformacao')),
  atacante       uuid references public.personagens(id) on delete set null,
  alvo           uuid references public.personagens(id) on delete set null,
  alvo_token     text check (alvo_token is null or length(alvo_token) <= 64),
  estado         text not null default 'pendente' check (estado in ('pendente', 'resolvida', 'cancelada')),
  dados          jsonb not null default '{}'::jsonb,
  resposta       jsonb,
  respondido_por uuid,
  criado         timestamptz not null default now(),
  resolvido      timestamptz
);
create index if not exists sfl_acoes_camp_idx on public.sfl_acoes(campanha_id, criado desc);
create index if not exists sfl_acoes_pend_idx on public.sfl_acoes(campanha_id) where estado = 'pendente';

-- DT escondida de um pedido de teste: só o mestre lê
create table if not exists public.sfl_acoes_dt (
  acao_id uuid primary key references public.sfl_acoes(id) on delete cascade,
  dt      int not null check (dt between 0 and 60)
);

-- a ficha é desta campanha (vale também para NPC, que o jogador não lê)
create or replace function public.sfl_da_campanha(p uuid, c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.personagens x where x.id = p and x.campanha_id = c);
$$;

-- quem pode editar uma ficha (a mesma regra de personagens_editar)
create or replace function public.sfl_pode_editar(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.personagens x where x.id = p and (
    x.user_id = auth.uid() or public.c_mestre(x.campanha_id)
    or (x.campanha_id is not null and public.c_gerir(x.campanha_id) and not x.privada and not x.npc)));
$$;

alter table public.sfl_acoes enable row level security;
alter table public.sfl_acoes_dt enable row level security;
drop policy if exists sfl_acoes_ver on public.sfl_acoes;
create policy sfl_acoes_ver on public.sfl_acoes for select to authenticated
  using (public.c_membro(campanha_id) or public.c_mestre(campanha_id));
drop policy if exists sfl_acoes_criar on public.sfl_acoes;
create policy sfl_acoes_criar on public.sfl_acoes for insert to authenticated
  with check (
    autor = auth.uid() and estado = 'pendente' and resposta is null and respondido_por is null and resolvido is null
    and (public.c_membro(campanha_id) or public.c_mestre(campanha_id))
    and (mesa_id is null or exists (select 1 from public.mesas m where m.id = mesa_id and m.campanha_id = sfl_acoes.campanha_id))
    and (atacante is null or (public.sfl_pode_editar(atacante) and public.sfl_da_campanha(atacante, campanha_id)))
    and (alvo is null or public.sfl_da_campanha(alvo, campanha_id))
    and (tipo <> 'teste' or public.c_mestre(campanha_id) or public.c_gerir(campanha_id))
    and (tipo <> 'transformacao' or (alvo is not null and public.sfl_pode_editar(alvo)))
    and (tipo in ('teste', 'transformacao') or atacante is not null or public.c_mestre(campanha_id) or public.c_gerir(campanha_id)));
drop policy if exists sfl_acoes_dt_ver on public.sfl_acoes_dt;
create policy sfl_acoes_dt_ver on public.sfl_acoes_dt for select to authenticated
  using (exists (select 1 from public.sfl_acoes a where a.id = acao_id and public.c_mestre(a.campanha_id)));
drop policy if exists sfl_acoes_dt_criar on public.sfl_acoes_dt;
create policy sfl_acoes_dt_criar on public.sfl_acoes_dt for insert to authenticated
  with check (exists (select 1 from public.sfl_acoes a where a.id = acao_id and a.autor = auth.uid() and public.c_mestre(a.campanha_id)));
revoke all on public.sfl_acoes, public.sfl_acoes_dt from anon;
grant select, insert on public.sfl_acoes, public.sfl_acoes_dt to authenticated;
revoke update, delete on public.sfl_acoes, public.sfl_acoes_dt from authenticated;

do $$ begin alter publication supabase_realtime add table public.sfl_acoes;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- limites (etapa 22) e só as 300 ações mais novas por campanha
drop trigger if exists limite_tamanho on public.sfl_acoes;
create trigger limite_tamanho before insert or update on public.sfl_acoes
  for each row execute function public.limite_tamanho('dados', '32768', 'resposta', '32768');
drop trigger if exists limite_ritmo on public.sfl_acoes;
create trigger limite_ritmo before insert or update or delete on public.sfl_acoes
  for each row execute function public.limite_ritmo('300');
create or replace function public.sfl_acoes_poda() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.sfl_acoes where campanha_id = new.campanha_id and id in (
    select id from public.sfl_acoes where campanha_id = new.campanha_id order by criado desc offset 300);
  return null;
end $$;
drop trigger if exists sfl_acoes_poda on public.sfl_acoes;
create trigger sfl_acoes_poda after insert on public.sfl_acoes for each row execute function public.sfl_acoes_poda();

-- aplica um efeito nos dados de uma ficha (não mexe em mais nada)
--   {"st":"pv|pe|medo|inf","d":-3}        soma no valor atual, entre 0 e o máximo
--   {"item":"<id>","quebrada":true}       marca a arma quebrada
--   {"item":"<id>","qtd":-1}              gasta (ou devolve) unidades
--   {"item":"<id>","carga":5}             balas no pente
--   {"cond":[...]}                        troca a lista de condições (até 20)
--   {"tratado":true|false}                ferimento já tratado com bandagem
--   {"uso":"chave","v":{"c":1,"s":1,"d":1}} marca um uso limitado (1 vez por cena/sessão)
create or replace function public.sfl_efeito(d jsonb, e jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare i int; v jsonb; mx numeric; c numeric; q numeric;
begin
  if jsonb_typeof(d) <> 'object' then d := '{}'::jsonb; end if;
  if jsonb_typeof(d->'sfl') is distinct from 'object' then d := jsonb_set(d, '{sfl}', '{}'::jsonb); end if;
  if e ? 'st' then
    if e->>'st' not in ('pv', 'pe', 'medo', 'inf') or jsonb_typeof(e->'d') <> 'number' then raise exception 'Efeito inválido.'; end if;
    select o - 1, x into i, v from jsonb_array_elements(coalesce(d->'stats', '[]'::jsonb)) with ordinality t(x, o) where x->>'id' = e->>'st' limit 1;
    if i is null then return d; end if;
    mx := case e->>'st' when 'medo' then 5 when 'inf' then 10 else coalesce((v->>'max')::numeric, 0) end;
    c := greatest(0, least(mx, coalesce((v->>'cur')::numeric, 0) + (e->>'d')::numeric));
    return jsonb_set(d, array['stats', i::text, 'cur'], to_jsonb(c));
  elsif e ? 'item' then
    select o - 1, x into i, v from jsonb_array_elements(coalesce(d->'inv'->'items', '[]'::jsonb)) with ordinality t(x, o) where x->>'id' = e->>'item' limit 1;
    if i is null then return d; end if;
    if e ? 'quebrada' then d := jsonb_set(d, array['inv', 'items', i::text, 'quebrada'], to_jsonb(coalesce((e->>'quebrada')::boolean, false))); end if;
    if e ? 'qtd' then q := greatest(0, coalesce((v->>'qtd')::numeric, 1) + (e->>'qtd')::numeric); d := jsonb_set(d, array['inv', 'items', i::text, 'qtd'], to_jsonb(q)); end if;
    if e ? 'carga' then d := jsonb_set(d, array['inv', 'items', i::text, 'carga'], to_jsonb(greatest(0, least(200, (e->>'carga')::int)))); end if;
    return d;
  elsif e ? 'cond' then
    if jsonb_typeof(e->'cond') <> 'array' or jsonb_array_length(e->'cond') > 20 or length((e->'cond')::text) > 4000 then raise exception 'Condições inválidas.'; end if;
    return jsonb_set(d, '{sfl,cond}', e->'cond');
  elsif e ? 'tratado' then
    return jsonb_set(d, '{sfl,tratado}', to_jsonb(coalesce((e->>'tratado')::boolean, false)));
  elsif e ? 'uso' then
    if length(e->>'uso') > 40 or jsonb_typeof(e->'v') <> 'object' or length((e->'v')::text) > 200 then raise exception 'Uso inválido.'; end if;
    if jsonb_typeof(d->'sfl'->'usos') is distinct from 'object' then d := jsonb_set(d, '{sfl,usos}', '{}'::jsonb); end if;
    return jsonb_set(d, array['sfl', 'usos', e->>'uso'], e->'v');
  end if;
  raise exception 'Efeito desconhecido.';
end $$;

-- grava efeitos na própria ficha (ou numa que eu posso editar) sem reescrever a ficha inteira
create or replace function public.sfl_ajustar(p_ficha uuid, p_efeitos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e jsonb; dd jsonb;
begin
  if auth.uid() is null or not public.sfl_pode_editar(p_ficha) then raise exception 'Sem permissão para alterar esta ficha.'; end if;
  if jsonb_typeof(p_efeitos) <> 'array' or jsonb_array_length(p_efeitos) > 20 then raise exception 'Efeitos inválidos.'; end if;
  select dados into dd from public.personagens where id = p_ficha for update;
  for e in select * from jsonb_array_elements(p_efeitos) loop dd := public.sfl_efeito(dd, e); end loop;
  update public.personagens set dados = dd where id = p_ficha;
  return dd;
end $$;

-- responde uma ação pendente e aplica os efeitos (f: "a" = quem agiu, "b" = o alvo)
create or replace function public.sfl_responder(p_acao uuid, p_resposta jsonb, p_efeitos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.sfl_acoes; u uuid := auth.uid(); e jsonb; fid uuid; dd jsonb; pode boolean;
begin
  if u is null then raise exception 'Entre na sua conta.'; end if;
  select * into a from public.sfl_acoes where id = p_acao for update;
  if not found then raise exception 'Ação não encontrada.'; end if;
  if a.estado <> 'pendente' then raise exception using errcode = 'P0001', message = 'Essa ação já foi resolvida.'; end if;
  pode := public.c_mestre(a.campanha_id)
    or (a.tipo in ('ataque', 'poder', 'teste', 'transformacao') and a.alvo is not null
        and exists (select 1 from public.personagens p where p.id = a.alvo and p.user_id = u))
    or (a.tipo in ('ataque', 'poder') and a.alvo is null and public.c_gerir(a.campanha_id))
    or (a.tipo = 'cura' and a.autor = u);
  if not pode then raise exception 'Sem permissão para responder esta ação.'; end if;
  p_efeitos := coalesce(p_efeitos, '[]'::jsonb);
  if jsonb_typeof(p_efeitos) <> 'array' or jsonb_array_length(p_efeitos) > 20 then raise exception 'Efeitos inválidos.'; end if;
  if p_resposta is not null and length(p_resposta::text) > 16000 then raise exception 'Resposta grande demais.'; end if;
  for e in select * from jsonb_array_elements(p_efeitos) loop
    fid := case e->>'f' when 'a' then a.atacante when 'b' then a.alvo end;
    if fid is null then raise exception 'Efeito sem ficha.'; end if;
    if a.tipo = 'teste' then raise exception 'Pedido de teste não muda a ficha.'; end if;
    if a.tipo = 'cura' and not public.c_mestre(a.campanha_id) and not coalesce(e->>'f' = 'b' and (
         (e->>'st' = 'pv' and (e->>'d')::numeric between 0 and 20) or (e->>'st' in ('medo', 'inf') and (e->>'d')::numeric between -3 and 0)
         or e ? 'cond' or e ? 'tratado'), false) then raise exception 'Efeito de cura não permitido.'; end if;
    if a.tipo in ('ataque', 'poder') and e->>'f' = 'a' and not public.c_mestre(a.campanha_id)
       and not public.sfl_pode_editar(a.atacante)
       and not coalesce((e->>'st' = 'pv' and (e->>'d')::numeric <= 0) or (e ? 'item' and e->>'quebrada' = 'true' and not e ? 'qtd' and not e ? 'carga'), false)
       then raise exception 'Efeito não permitido em quem atacou.'; end if;
    select dados into dd from public.personagens where id = fid for update;
    update public.personagens set dados = public.sfl_efeito(dd, e) where id = fid;
  end loop;
  update public.sfl_acoes set estado = 'resolvida', resposta = coalesce(p_resposta, '{}'::jsonb), respondido_por = u, resolvido = now()
    where id = a.id returning * into a;
  return to_jsonb(a);
end $$;

-- Infecção 10: aliados intervêm (Segurar a mão, Segurar o dom, Cura para tudo, Vacina, laço humano) até a rolagem de Vontade
create or replace function public.sfl_intervir(p_acao uuid, p_reduz int, p_origem text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.sfl_acoes; u uuid := auth.uid(); dd jsonb; inf numeric; n text;
begin
  select * into a from public.sfl_acoes where id = p_acao for update;
  if not found or a.tipo <> 'transformacao' then raise exception 'Janela de transformação não encontrada.'; end if;
  if a.estado <> 'pendente' then raise exception using errcode = 'P0001', message = 'A rolagem de Vontade já aconteceu.'; end if;
  if u is null or not (public.c_membro(a.campanha_id) or public.c_mestre(a.campanha_id)) then raise exception 'Sem permissão.'; end if;
  if p_reduz is null or p_reduz < 1 or p_reduz > 3 then raise exception 'Redução entre 1 e 3.'; end if;
  if jsonb_array_length(coalesce(a.dados->'intervencoes', '[]'::jsonb)) >= 8 then raise exception 'Intervenções demais.'; end if;
  select nome into n from public.profiles where id = u;
  select dados into dd from public.personagens where id = a.alvo for update;
  dd := public.sfl_efeito(dd, jsonb_build_object('st', 'inf', 'd', -p_reduz));
  update public.personagens set dados = dd where id = a.alvo;
  select (x->>'cur')::numeric into inf from jsonb_array_elements(dd->'stats') x where x->>'id' = 'inf' limit 1;
  a.dados := jsonb_set(a.dados, '{intervencoes}', coalesce(a.dados->'intervencoes', '[]'::jsonb)
    || jsonb_build_array(jsonb_build_object('u', u, 'n', left(coalesce(n, ''), 40), 'origem', left(coalesce(p_origem, ''), 60), 'reduz', p_reduz)));
  if inf < 10 then
    update public.sfl_acoes set dados = a.dados, estado = 'resolvida', resposta = jsonb_build_object('evitada', true, 'inf', inf),
      respondido_por = u, resolvido = now() where id = a.id returning * into a;
  else
    update public.sfl_acoes set dados = a.dados where id = a.id returning * into a;
  end if;
  return to_jsonb(a);
end $$;

-- quem criou (ou o mestre) cancela uma ação ainda pendente
create or replace function public.sfl_cancelar(p_acao uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.sfl_acoes set estado = 'cancelada', respondido_por = auth.uid(), resolvido = now()
    where id = p_acao and estado = 'pendente' and (autor = auth.uid() or public.c_mestre(campanha_id));
  if not found then raise exception 'Não dá para cancelar esta ação.'; end if;
end $$;

-- Persuasão em grupo da transformação: cada aliado registra a própria rolagem enquanto a janela está aberta
create or replace function public.sfl_grupo(p_acao uuid, p_total int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.sfl_acoes; u uuid := auth.uid(); n text;
begin
  select * into a from public.sfl_acoes where id = p_acao for update;
  if not found or a.tipo <> 'transformacao' then raise exception 'Janela de transformação não encontrada.'; end if;
  if a.estado <> 'pendente' then raise exception using errcode = 'P0001', message = 'A rolagem de Vontade já aconteceu.'; end if;
  if u is null or not (public.c_membro(a.campanha_id) or public.c_mestre(a.campanha_id)) then raise exception 'Sem permissão.'; end if;
  if exists (select 1 from public.personagens p where p.id = a.alvo and p.user_id = u) then raise exception 'Quem está se transformando rola Vontade, não Persuasão.'; end if;
  if p_total is null or p_total < -5 or p_total > 60 then raise exception 'Total inválido.'; end if;
  if exists (select 1 from jsonb_array_elements(coalesce(a.dados->'grupo', '[]'::jsonb)) x where x->>'u' = u::text) then raise exception 'Você já rolou.'; end if;
  select nome into n from public.profiles where id = u;
  update public.sfl_acoes set dados = jsonb_set(dados, '{grupo}', coalesce(dados->'grupo', '[]'::jsonb)
    || jsonb_build_array(jsonb_build_object('u', u, 'n', left(coalesce(n, ''), 40), 'total', p_total))) where id = a.id returning * into a;
  return to_jsonb(a);
end $$;

-- segredo da vida normal e última lembrança: só o dono da ficha e o mestre da campanha
create table if not exists public.sfl_privado (
  personagem_id uuid primary key references public.personagens(id) on delete cascade,
  segredo   text not null default '' check (length(segredo) <= 4000),
  lembranca text not null default '' check (length(lembranca) <= 4000),
  atualizado timestamptz not null default now()
);
alter table public.sfl_privado enable row level security;
create or replace function public.sfl_ve_privado(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.personagens x where x.id = p and (x.user_id = auth.uid() or public.c_mestre(x.campanha_id)));
$$;
drop policy if exists sfl_privado_ver on public.sfl_privado;
create policy sfl_privado_ver on public.sfl_privado for select to authenticated using (public.sfl_ve_privado(personagem_id));
drop policy if exists sfl_privado_criar on public.sfl_privado;
create policy sfl_privado_criar on public.sfl_privado for insert to authenticated with check (public.sfl_ve_privado(personagem_id));
drop policy if exists sfl_privado_editar on public.sfl_privado;
create policy sfl_privado_editar on public.sfl_privado for update to authenticated using (public.sfl_ve_privado(personagem_id)) with check (public.sfl_ve_privado(personagem_id));
revoke all on public.sfl_privado from anon;
grant select, insert, update on public.sfl_privado to authenticated;
drop trigger if exists limite_ritmo on public.sfl_privado;
create trigger limite_ritmo before insert or update or delete on public.sfl_privado for each row execute function public.limite_ritmo('300');

-- travas do mestre na ficha do SFL: só o mestre da campanha muda o marco, os marcos de infectado e a aprovação
-- da habilidade própria (sfl.hpOk guarda a versão aprovada). Ficha que entra numa campanha SFL começa sem eles.
create or replace function public.sfl_travas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; o jsonb;
begin
  if auth.uid() is null or new.campanha_id is null or public.c_mestre(new.campanha_id)
     or not exists (select 1 from public.campanhas c where c.id = new.campanha_id and c.sistema = 'sfl') then return new; end if;
  if tg_op = 'INSERT' or old.campanha_id is distinct from new.campanha_id then o := '{}'::jsonb; else o := coalesce(old.dados->'sfl', '{}'::jsonb); end if;
  if jsonb_typeof(new.dados) <> 'object' then return new; end if;
  if jsonb_typeof(new.dados->'sfl') is distinct from 'object' then return new; end if;
  foreach k in array array['marco', 'marcosInf', 'hpOk'] loop
    if (new.dados->'sfl'->k) is distinct from (o->k) then
      new.dados := case when o ? k then jsonb_set(new.dados, array['sfl', k], o->k) else new.dados #- array['sfl', k] end;
    end if;
  end loop;
  return new;
end $$;
revoke all on function public.sfl_travas() from public, anon, authenticated;
drop trigger if exists sfl_travas on public.personagens;
create trigger sfl_travas before insert or update on public.personagens for each row execute function public.sfl_travas();

revoke all on function public.sfl_pode_editar(uuid) from public, anon;
revoke all on function public.sfl_da_campanha(uuid, uuid) from public, anon;
grant execute on function public.sfl_da_campanha(uuid, uuid) to authenticated;
revoke all on function public.sfl_efeito(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.sfl_ajustar(uuid, jsonb) from public, anon;
revoke all on function public.sfl_responder(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.sfl_intervir(uuid, int, text) from public, anon;
revoke all on function public.sfl_cancelar(uuid) from public, anon;
revoke all on function public.sfl_acoes_poda() from public, anon, authenticated;
grant execute on function public.sfl_pode_editar(uuid) to authenticated;
grant execute on function public.sfl_ajustar(uuid, jsonb) to authenticated;
grant execute on function public.sfl_responder(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.sfl_intervir(uuid, int, text) to authenticated;
grant execute on function public.sfl_cancelar(uuid) to authenticated;
revoke all on function public.sfl_grupo(uuid, int) from public, anon;
grant execute on function public.sfl_grupo(uuid, int) to authenticated;
revoke all on function public.sfl_ve_privado(uuid) from public, anon;
grant execute on function public.sfl_ve_privado(uuid) to authenticated;
