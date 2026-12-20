-- Etapa 39: reputação comercial e idempotência de turno/suprimentos SFL.
-- Aplicar após etapas 5 e 31. Re-executável. Desfazer em schema_etapa39_sfl_cobertura_desfazer.sql.
alter table public.lojas add column if not exists sfl_faccao text;
create or replace function public.sfl_preco_loja(p_preco numeric,p_camp uuid,p_faccao text) returns numeric
language plpgsql stable security invoker set search_path = '' as $$
declare c public.campanhas; r numeric := 0; valor text;
begin
  if p_faccao is null or length(p_faccao)=0 then return p_preco; end if;
  select * into c from public.campanhas where id=p_camp;
  if c.sistema is distinct from 'sfl' then return p_preco; end if;
  valor := c.config->'sfl'->'rep'->>p_faccao;
  if valor ~ '^-?[0-9]+$' then r:=greatest(-3,least(3,valor::numeric)); end if;
  return round(p_preco * (case when r >= 0 then 1-r/15 else 1-r*2/15 end),2);
end $$;
revoke all on function public.sfl_preco_loja(numeric,uuid,text) from public,anon;
grant execute on function public.sfl_preco_loja(numeric,uuid,text) to authenticated;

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
    -- Duas respostas a ataques distintos na mesma rodada não podem consumir a mesma reação.
    -- A transação já segura o lock da ficha; a exceção reverte todos os efeitos.
    if e->>'uso' in ('turno-acao','turno-movimento','turno-reacao') and
       coalesce(d->'sfl'->'usos'->(e->>'uso')->>'r','') <> '' and
       d->'sfl'->'usos'->(e->>'uso')->>'r' = e->'v'->>'r' and
       d->'sfl'->'usos'->(e->>'uso')->>'c' = e->'v'->>'c' and
       d->'sfl'->'usos'->(e->>'uso')->>'s' = e->'v'->>'s' then
      raise exception 'Essa ação ou reação já foi usada nesta rodada.';
    end if;
    if e->>'uso' = 'sobrevivencia-dia' and d->'sfl'->'usos'->'sobrevivencia-dia'->>'d' = e->'v'->>'d' then
      raise exception 'Suprimentos deste dia já processados.';
    end if;
    if length(e->>'uso') > 40 or jsonb_typeof(e->'v') <> 'object' or length((e->'v')::text) > 200 then raise exception 'Uso inválido.'; end if;
    if jsonb_typeof(d->'sfl'->'usos') is distinct from 'object' then d := jsonb_set(d, '{sfl,usos}', '{}'::jsonb); end if;
    return jsonb_set(d, array['sfl', 'usos', e->>'uso'], e->'v');
  end if;
  raise exception 'Efeito desconhecido.';
end $$;

create or replace function public.comprar(p_item uuid, p_ficha uuid, p_qtd int default 1) returns void
language plpgsql security definer set search_path = '' as $$
declare li public.loja_itens; lj public.lojas; p public.personagens; total numeric; it jsonb; itens jsonb; i int; achou boolean := false;
begin
  if auth.uid() is null then raise exception 'Faça login'; end if;
  if p_qtd is null or p_qtd < 1 or p_qtd > 999 then raise exception 'Quantidade inválida'; end if;
  select * into li from public.loja_itens where id = p_item for update;
  if not found then raise exception 'Item não encontrado'; end if;
  select * into lj from public.lojas where id = li.loja_id;
  if not lj.aberta and not public.c_mestre(lj.campanha_id) then raise exception 'Esta loja está fechada'; end if;
  select * into p from public.personagens where id = p_ficha for update;
  if not found then raise exception 'Ficha não encontrada'; end if;
  if p.campanha_id is distinct from lj.campanha_id then raise exception 'Esta ficha não é desta campanha'; end if;
  if p.user_id <> auth.uid() and not public.c_mestre(lj.campanha_id) then raise exception 'Só o dono da ficha compra para ela'; end if;
  if li.estoque is not null and li.estoque < p_qtd then raise exception 'Estoque insuficiente'; end if;
  total := public.sfl_preco_loja(li.preco,lj.campanha_id,lj.sfl_faccao) * p_qtd;
  if p.dinheiro < total then raise exception 'Dinheiro insuficiente'; end if;

  itens := case when jsonb_typeof(p.dados->'inv'->'items') = 'array' then p.dados->'inv'->'items' else '[]'::jsonb end;
  -- mesmo item da mesma loja já no inventário: soma a quantidade
  for i in 0 .. jsonb_array_length(itens) - 1 loop
    if itens->i->>'ref' = li.id::text then
      itens := jsonb_set(itens, array[i::text, 'qtd'],
                 to_jsonb(coalesce(case when (itens->i->>'qtd') ~ '^[0-9.]+$' then (itens->i->>'qtd')::numeric end, 0) + p_qtd));
      achou := true; exit;
    end if;
  end loop;
  if not achou then
    it := coalesce(li.item, '{}'::jsonb) || jsonb_build_object('id', substr(md5(random()::text), 1, 8), 'qtd', p_qtd, 'ref', li.id::text, 'eq', false);
    itens := itens || jsonb_build_array(it);
  end if;

  if li.estoque is not null then update public.loja_itens set estoque = estoque - p_qtd where id = li.id; end if;
  perform set_config('openrpg.compra', '1', true);
  update public.personagens
     set dinheiro = dinheiro - total,
         dados = jsonb_set(case when jsonb_typeof(coalesce(dados->'inv', 'null')) = 'object' then dados
                                else jsonb_set(coalesce(dados, '{}'::jsonb), '{inv}', '{"items":[]}'::jsonb) end,
                           '{inv,items}', itens)
   where id = p.id;
  perform set_config('openrpg.compra', '', true);
  insert into public.loja_compras(campanha_id, loja_id, personagem_id, user_id, item_nome, qtd, total)
    values (lj.campanha_id, lj.id, p.id, auth.uid(), coalesce(li.item->>'n', ''), p_qtd, total);
end $$;
revoke all on function public.comprar(uuid,uuid,int) from public,anon;
grant execute on function public.comprar(uuid,uuid,int) to authenticated;
