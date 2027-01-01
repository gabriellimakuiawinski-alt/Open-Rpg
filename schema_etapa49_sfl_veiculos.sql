-- Etapa 49 (01/01/2027): veículos do Search For Light (livro V1.3, cap. 14). Re-executável. Não cria tabela nem mexe em dado.
-- A base e os veículos ficam em campanhas.config.sfl: todos da campanha leem e só o mestre grava (política que já existe).
-- Esta função deixa o jogador que tem ficha na campanha mexer SÓ no estado de um veículo:
--   {"int": n} Integridade (somar), {"tq": n} tanque (somar), {"est": n} estágio da perseguição, {"cond": "<ficha>" ou ""} volante.
-- Jogador: int de -24 a +8, tq de -1 a +1, volante só com a própria ficha. Nunca toca na base.
create or replace function public.sfl_veiculo(p_camp uuid, p_veic text, p_ef jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); cfg jsonb; v jsonb; i int; m boolean; d numeric; mx numeric; fid uuid; fn text;
begin
  if u is null then raise exception 'Entre na sua conta.'; end if;
  m := public.c_mestre(p_camp);
  if not m and not (public.c_membro(p_camp) and exists (select 1 from public.personagens p where p.campanha_id = p_camp and p.user_id = u and not p.npc))
    then raise exception 'Sem permissão para mexer neste veículo.'; end if;
  if jsonb_typeof(p_ef) is distinct from 'object' or length(p_ef::text) > 500 then raise exception 'Efeito inválido.'; end if;
  select config into cfg from public.campanhas where id = p_camp and sistema = 'sfl' for update;
  if cfg is null or jsonb_typeof(cfg->'sfl'->'veiculos') is distinct from 'array' then raise exception 'Veículo não encontrado.'; end if;
  select (t.n - 1)::int, t.x into i, v from jsonb_array_elements(cfg->'sfl'->'veiculos') with ordinality t(x, n) where t.x->>'id' = p_veic limit 1;
  if v is null then raise exception 'Veículo não encontrado.'; end if;
  if not m and coalesce(v->>'cond', '') <> '' and not (p_ef ? 'cond')
     and not exists (select 1 from public.personagens p where p.id::text = v->>'cond' and p.user_id = u)
     and (p_ef ? 'est' or coalesce((p_ef->>'int')::numeric, 0) < 0 or coalesce((p_ef->>'tq')::numeric, 0) < 0)
    then raise exception 'Outra pessoa está no volante.'; end if;
  if p_ef ? 'int' then
    d := round((p_ef->>'int')::numeric); if not m and d not between -24 and 8 then raise exception 'Efeito não permitido.'; end if;
    mx := coalesce((v->>'intMax')::numeric, 0); v := jsonb_set(v, '{int}', to_jsonb(greatest(0, least(mx, coalesce((v->>'int')::numeric, mx) + d))));
  end if;
  if p_ef ? 'tq' then
    d := round((p_ef->>'tq')::numeric); if not m and d not between -1 and 1 then raise exception 'Efeito não permitido.'; end if;
    mx := coalesce((v->>'tqMax')::numeric, 0); v := jsonb_set(v, '{tq}', to_jsonb(greatest(0, least(mx, coalesce((v->>'tq')::numeric, 0) + d))));
  end if;
  if p_ef ? 'est' then v := jsonb_set(v, '{est}', to_jsonb(greatest(0, least(6, round((p_ef->>'est')::numeric))))); end if;
  if p_ef ? 'cond' then
    if coalesce(p_ef->>'cond', '') = '' then
      if not m and coalesce(v->>'cond', '') <> '' and not exists (select 1 from public.personagens p where p.id::text = v->>'cond' and p.user_id = u)
        then raise exception 'Outra pessoa está no volante.'; end if;
      v := v || '{"cond":"","condN":"","est":0}'::jsonb;
    else
      fid := (p_ef->>'cond')::uuid;
      select p.nome into fn from public.personagens p where p.id = fid and p.campanha_id = p_camp and (m or p.user_id = u);
      if not found then raise exception 'Essa ficha não pode pegar o volante.'; end if;
      if not m and coalesce(v->>'cond', '') not in ('', fid::text) then raise exception 'Outra pessoa está no volante.'; end if;
      v := v || jsonb_build_object('cond', fid::text, 'condN', left(coalesce(fn, ''), 60));
    end if;
  end if;
  update public.campanhas set config = jsonb_set(cfg, array['sfl', 'veiculos', i::text], v) where id = p_camp;
  return v;
end $$;
revoke all on function public.sfl_veiculo(uuid, text, jsonb) from public, anon;
grant execute on function public.sfl_veiculo(uuid, text, jsonb) to authenticated;
