-- =====================================================================
-- OPEN RPG — ETAPA 44 (22/12/2026): mesa mais rápida
--
-- Depende da etapa 43. Re-executável. Para desfazer: schema_etapa44_mesa_rapida_desfazer.sql
-- 1) arquivos.leve: o token pesado ganha uma cópia leve no Storage, em <mesa>/<arquivo>-leve.
--    O original continua guardado. Quem vê o arquivo vê a cópia; só o dono dele ou mestre/admin grava e apaga.
-- 2) Leitura de arquivos, tokens e mapas: as MESMAS permissões de antes, mas o banco monta a lista do que a pessoa
--    pode ver uma vez por consulta (antes repetia a conta em cada linha: ~5 ms por arquivo para o jogador).
-- =====================================================================
alter table public.arquivos add column if not exists leve boolean not null default false;

-- mesas que a pessoa gerencia (igual a pode_gerir)
create or replace function public.mesas_que_gerencio() returns setof uuid
language sql stable security definer set search_path = public as $$
  select mesa_id from public.membros where user_id = auth.uid() and papel in ('mestre', 'admin')
  union
  select x.id from public.mesas x join public.campanhas c on c.id = x.campanha_id where c.mestre_id = auth.uid();
$$;
revoke execute on function public.mesas_que_gerencio() from public, anon;
grant execute on function public.mesas_que_gerencio() to authenticated;

-- cenas que a pessoa gerencia
create or replace function public.cenas_que_gerencio() returns setof uuid
language sql stable security definer set search_path = public as $$
  select s.id from public.cenas s where s.mesa_id in (select public.mesas_que_gerencio());
$$;
revoke execute on function public.cenas_que_gerencio() from public, anon;
grant execute on function public.cenas_que_gerencio() to authenticated;

-- cenas que a pessoa vê (igual a cena_visivel)
create or replace function public.cenas_que_vejo() returns setof uuid
language sql stable security definer set search_path = public as $$
  select public.cenas_que_gerencio()
  union
  select s.id from public.membros b join public.mesas m on m.id = b.mesa_id join public.cenas s on s.id = m.cena_ativa and s.mesa_id = m.id
  where b.user_id = auth.uid();
$$;
revoke execute on function public.cenas_que_vejo() from public, anon;
grant execute on function public.cenas_que_vejo() to authenticated;

-- arquivos em uso no que a pessoa vê (igual a arquivo_em_uso)
create or replace function public.arquivos_em_uso() returns setof uuid
language sql stable security definer set search_path = public as $$
  with ger as materialized (select public.mesas_que_gerencio() as id),
  v as materialized (select s.id, s.interiores, s.mesa_id in (select id from ger) as g from public.cenas s where s.id in (select public.cenas_que_vejo())),
  t as materialized (select k.imagem_id, k.imagem_caido_id, k.alts from public.tokens k join v on v.id = k.cena_id where not k.oculto or v.g)
  select imagem_id from t where imagem_id is not null
  union select imagem_caido_id from t where imagem_caido_id is not null
  union select q from t cross join lateral unnest(t.alts) q where q is not null
  union select mc.arquivo_id from public.mapas_cena mc join v on v.id = mc.cena_id
  union select a.id from v cross join lateral jsonb_array_elements(v.interiores) e join public.arquivos a on a.id::text = e->>'i'
  union select a.id from public.membros b join public.mesas m on m.id = b.mesa_id
    cross join lateral jsonb_array_elements(case when jsonb_typeof(m.cinema->'passos') = 'array' then m.cinema->'passos' else '[]'::jsonb end) e
    join public.arquivos a on a.id::text = e->>'img'
    where b.user_id = auth.uid();
$$;
revoke execute on function public.arquivos_em_uso() from public, anon;
grant execute on function public.arquivos_em_uso() to authenticated;

drop policy if exists tokens_ver on public.tokens;
create policy tokens_ver on public.tokens for select to authenticated
  using (cena_id in (select public.cenas_que_vejo()) and (not oculto or cena_id in (select public.cenas_que_gerencio())));

drop policy if exists mapas_ver on public.mapas_cena;
create policy mapas_ver on public.mapas_cena for select to authenticated
  using (cena_id in (select public.cenas_que_vejo()));

drop policy if exists arquivos_ver on public.arquivos;
create policy arquivos_ver on public.arquivos for select to authenticated
  using ((tipo <> 'aud' and mesa_id in (select public.mesas_que_gerencio()))
      or (tipo <> 'aud' and id in (select public.arquivos_em_uso()))
      or (tipo = 'aud' and public.eh_mestre(mesa_id))
      or (criado_por = (select auth.uid()) and public.eh_membro(mesa_id))
      or (tipo = 'aud' and efeito and public.eh_membro(mesa_id))
      or (tipo = 'aud' and public.musica_em_uso(id)));

-- cópia leve: <mesa>/<arquivo>-leve, só de imagem que não é mapa
create or replace function public.arquivo_leve_pode(obj text, acao text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare a public.arquivos;
begin
  if auth.uid() is null or obj is null or obj !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-leve$' then
    return false;
  end if;
  select * into a from public.arquivos where id = substr(obj, 38, 36)::uuid and mesa_id = left(obj, 36)::uuid and tipo in ('chr', 'prop', 'mnt');
  if not found then return false; end if;
  if public.pode_gerir(a.mesa_id) or (a.criado_por = auth.uid() and public.eh_membro(a.mesa_id)) then return true; end if;
  return acao = 'ler' and public.arquivo_em_uso(a.id);
end $$;
revoke execute on function public.arquivo_leve_pode(text, text) from public, anon;
grant execute on function public.arquivo_leve_pode(text, text) to authenticated;

drop policy if exists mesa_leve_ler on storage.objects;
create policy mesa_leve_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-arquivos' and public.arquivo_leve_pode(name, 'ler'));
drop policy if exists mesa_leve_enviar on storage.objects;
create policy mesa_leve_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'mesa-arquivos' and public.arquivo_leve_pode(name, 'gravar'));
drop policy if exists mesa_leve_apagar on storage.objects;
create policy mesa_leve_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'mesa-arquivos' and public.arquivo_leve_pode(name, 'gravar'));
