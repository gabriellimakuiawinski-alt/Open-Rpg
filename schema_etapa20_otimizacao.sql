-- Etapa 20: varredura de segurança e desempenho (30/11/2026)
-- Re-executável. Depois da etapa 19. Não muda dados nem regras de permissão:
--  1) políticas RLS: auth.uid() vira (select auth.uid()) (calculado 1 vez por consulta, não por linha)
--  2) funções: anon e public deixam de executar as funções do Open RPG (todo acesso exige login);
--     funções de gatilho não podem ser chamadas pela API (continuam funcionando como gatilho)
--  3) search_path fixo nas funções auxiliares que faltavam
--  4) índices nas chaves estrangeiras sem índice (consultas e exclusões em cascata mais rápidas)
--  5) políticas "mestre faz tudo" + "ver" duplicadas no SELECT viram políticas separadas por ação
--  6) gatilho token_luz_auto não recalcula a luz quando o token só anda/gira (cada arrasto ficava mais lento)

-- 1) RLS initplan -------------------------------------------------------------
do $$
declare r record; q text; c text; s text;
begin
  for r in select tablename, policyname, qual, with_check from pg_policies
           where schemaname = 'public' and tablename not like 'sm\_%'
             and (coalesce(qual,'') ~ 'auth\.uid\(\)' or coalesce(with_check,'') ~ 'auth\.uid\(\)')
  loop
    q := case when r.qual is null then null
              else regexp_replace(r.qual, 'auth\.uid\(\)(?! AS uid)', '(select auth.uid())', 'g') end;
    c := case when r.with_check is null then null
              else regexp_replace(r.with_check, 'auth\.uid\(\)(?! AS uid)', '(select auth.uid())', 'g') end;
    if q is not distinct from r.qual and c is not distinct from r.with_check then continue; end if;
    s := format('alter policy %I on public.%I', r.policyname, r.tablename);
    if q is not null then s := s || format(' using (%s)', q); end if;
    if c is not null then s := s || format(' with check (%s)', c); end if;
    execute s;
  end loop;
end $$;

-- 2) quem pode executar as funções -------------------------------------------
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as f, p.prorettype = 'trigger'::regtype as gatilho
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname not like 'sm\_%'
  loop
    execute format('revoke execute on function %s from public, anon', r.f);
    if r.gatilho then
      execute format('revoke execute on function %s from authenticated', r.f);
    else
      execute format('grant execute on function %s to authenticated', r.f);
    end if;
    execute format('grant execute on function %s to service_role', r.f);
  end loop;
end $$;

-- 3) search_path fixo ----------------------------------------------------------
alter function public.arquivo_imutavel() set search_path = public;
alter function public.barras_da_ficha(jsonb) set search_path = public;
alter function public.gerar_codigo() set search_path = public;
alter function public.luz_da_ficha(jsonb) set search_path = public;
alter function public.num_ou(text, numeric) set search_path = public;
alter function public.stat_de(jsonb, text) set search_path = public;
alter function public.stats_aplica(jsonb, text, jsonb, jsonb) set search_path = public;

-- 4) índices nas chaves estrangeiras --------------------------------------------
create index if not exists arquivos_criado_por_idx      on public.arquivos (criado_por);
create index if not exists arquivos_pasta_idx           on public.arquivos (pasta_id);
create index if not exists campanhas_mestre_idx         on public.campanhas (mestre_id);
create index if not exists catalogo_criado_por_idx      on public.catalogo (criado_por);
create index if not exists loja_compras_loja_idx        on public.loja_compras (loja_id);
create index if not exists loja_compras_pers_idx        on public.loja_compras (personagem_id);
create index if not exists loja_compras_user_idx        on public.loja_compras (user_id);
create index if not exists mapas_cena_arquivo_idx       on public.mapas_cena (arquivo_id);
create index if not exists membros_user_idx             on public.membros (user_id);
create index if not exists mesas_cena_ativa_idx         on public.mesas (cena_ativa);
create index if not exists mesas_mestre_idx             on public.mesas (mestre_id);
create index if not exists mesas_musica_idx             on public.mesas (musica_id);
create index if not exists notas_jogador_user_idx       on public.notas_jogador (user_id);
create index if not exists pastas_mesa_idx              on public.pastas (mesa_id);
create index if not exists playlists_mesa_idx           on public.playlists (mesa_id);
create index if not exists quadro_ligacoes_para_idx     on public.quadro_ligacoes (para);
create index if not exists tokens_criado_por_idx        on public.tokens (criado_por);
create index if not exists tokens_imagem_caido_idx      on public.tokens (imagem_caido_id);
create index if not exists tokens_imagem_idx            on public.tokens (imagem_id);
create index if not exists tokens_personagem_idx        on public.tokens (personagem_id);

-- 5) políticas separadas por ação (o SELECT já é coberto pela política "ver") ------
do $$
declare t text; cond text;
begin
  foreach t in array array['lojas','loja_itens','cidade_grupo','cidade_jogador'] loop
    cond := case t when 'lojas' then 'public.c_mestre(campanha_id)'
                   when 'loja_itens' then 'public.c_mestre(public.loja_campanha(loja_id))'
                   else 'public.c_gerir(campanha_id)' end;
    execute format('drop policy if exists %I on public.%I', t || '_mestre', t);
    execute format('drop policy if exists %I on public.%I', t || '_mestre_criar', t);
    execute format('drop policy if exists %I on public.%I', t || '_mestre_editar', t);
    execute format('drop policy if exists %I on public.%I', t || '_mestre_apagar', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)', t || '_mestre_criar', t, cond);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', t || '_mestre_editar', t, cond, cond);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)', t || '_mestre_apagar', t, cond);
  end loop;
end $$;

-- 6) luz automática do token: não recalcula quando ele só anda/gira ---------------
create or replace function public.token_luz_auto() returns trigger
language plpgsql security definer set search_path = public as $$
declare sis text; gm numeric; f jsonb; l jsonb; modo text; m numeric; ligada boolean;
begin
  if new.personagem_id is null then return new; end if;
  -- só posição/giro/tamanho mudou: a luz depende só da ficha, da cena e de lm/lo
  if tg_op = 'UPDATE' and new.dados is not distinct from old.dados
     and new.personagem_id is not distinct from old.personagem_id
     and new.cena_id is not distinct from old.cena_id
     and (new.x, new.y, new.rot, new.tam) is distinct from (old.x, old.y, old.rot, old.tam) then
    return new;
  end if;
  select c.sistema, ce.grade_m into sis, gm
    from public.cenas ce join public.mesas me on me.id = ce.mesa_id
    left join public.campanhas c on c.id = me.campanha_id
   where ce.id = new.cena_id;
  if coalesce(sis, '') <> 'op' then return new; end if;
  select dados into f from public.personagens where id = new.personagem_id;
  l := public.luz_da_ficha(f);
  modo := case when coalesce(new.dados->>'lm', '') = 'c' then 'c' else 'l' end;
  m := public.num_ou(l->>modo, 0);
  ligada := coalesce(new.dados->>'lo', '0') in ('1', 'true');
  if gm is null or gm <= 0 then gm := 1.5; end if;
  new.dados := coalesce(new.dados, '{}'::jsonb)
    || jsonb_build_object('lz', round(m / gm * 2) / 2, 'lo', case when ligada and m > 0 then 1 else 0 end);
  return new;
end $$;
revoke execute on function public.token_luz_auto() from public, anon, authenticated;
