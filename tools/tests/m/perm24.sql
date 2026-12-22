-- Etapa 44: as listas por consulta dão exatamente as mesmas permissões das funções antigas; cópia leve do token.
\set M 'a2400000-0000-0000-0000-000000000001'
\set A 'a2400000-0000-0000-0000-000000000002'
\set J 'a2400000-0000-0000-0000-000000000003'
\set X 'a2400000-0000-0000-0000-000000000004'
\set C 'b2400000-0000-0000-0000-000000000001'
\set T 'c2400000-0000-0000-0000-000000000001'
\set S1 'd2400000-0000-0000-0000-000000000001'
\set S2 'd2400000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
create or replace function public.ve(n text) returns boolean language sql as $$ select exists(select 1 from storage.objects where bucket_id='mesa-arquivos' and name=n) $$;
grant execute on function public.ve(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) select v::uuid, v||'@x', '{"nome":"p"}' from unnest(array[:'M',:'A',:'J',:'X']) v;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp',:'M');
insert into public.mesas(id,nome,mestre_id,campanha_id) values (:'T','Mesa',:'M',:'C');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'A','admin'),(:'C',:'J','jogador') on conflict do nothing;
insert into public.membros(mesa_id,user_id,papel) values (:'T',:'A','admin'),(:'T',:'J','jogador') on conflict (mesa_id,user_id) do update set papel=excluded.papel;
-- arquivos 1..12: 1 token visível, 2 token oculto, 3 caído, 4 alternativa, 5 mapa da cena ativa, 6 mapa de outra cena, 7 interior, 8 cinema, 9 solto, 10 áudio, 11 efeito, 12 token de outra cena
insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por,efeito)
 select ('e2400000-0000-0000-0000-0000000000'||lpad(i::text,2,'0'))::uuid,:'T',case when i in (5,6,7) then 'mapa' when i in (10,11) then 'aud' else 'chr' end,'a'||i,:'T'||'/a'||i,'image/png',10,:'M',i=11 from generate_series(1,12) i;
insert into public.cenas(id,mesa_id,nome,interiores) values (:'S1',:'T','Ativa','[{"i":"e2400000-0000-0000-0000-000000000007"}]'),(:'S2',:'T','Outra','[]');
insert into public.mapas_cena(cena_id,arquivo_id) values (:'S1','e2400000-0000-0000-0000-000000000005'),(:'S2','e2400000-0000-0000-0000-000000000006');
insert into public.tokens(cena_id,nome,imagem_id,imagem_caido_id,alts,oculto,criado_por) values
 (:'S1','v','e2400000-0000-0000-0000-000000000001','e2400000-0000-0000-0000-000000000003',array['e2400000-0000-0000-0000-000000000004']::uuid[],false,:'M'),
 (:'S1','o','e2400000-0000-0000-0000-000000000002',null,'{}',true,:'M'),
 (:'S2','x','e2400000-0000-0000-0000-000000000012',null,'{}',false,:'M');
update public.mesas set cena_ativa=:'S1', cinema='{"passos":[{"t":"imagem","img":"e2400000-0000-0000-0000-000000000008"}]}' where id=:'T';
insert into storage.objects(bucket_id,name) select 'mesa-arquivos',path from public.arquivos where mesa_id=:'T';
-- compara o que cada pessoa vê com a conta das funções antigas (feita sem RLS)
create or replace function public.antigo(q text) returns text language sql stable security definer set search_path=public as $$
 select case q
  when 'a' then (select string_agg(nome,',' order by nome) from arquivos where mesa_id='c2400000-0000-0000-0000-000000000001' and ((tipo='aud' and eh_mestre(mesa_id)) or (tipo<>'aud' and pode_gerir(mesa_id)) or (criado_por=auth.uid() and eh_membro(mesa_id)) or (tipo<>'aud' and arquivo_em_uso(id)) or (tipo='aud' and efeito and eh_membro(mesa_id)) or (tipo='aud' and musica_em_uso(id))))
  when 't' then (select string_agg(nome,',' order by nome) from tokens where cena_visivel(cena_id) and (not oculto or pode_gerir(mesa_da_cena(cena_id))))
  else (select string_agg(id::text,',' order by id) from mapas_cena where cena_visivel(cena_id)) end $$;
grant execute on function public.antigo(text) to authenticated;
create or replace function public.agora_ve(q text) returns text language sql stable as $$
 select case q when 'a' then (select string_agg(nome,',' order by nome) from public.arquivos where mesa_id='c2400000-0000-0000-0000-000000000001')
  when 't' then (select string_agg(nome,',' order by nome) from public.tokens) else (select string_agg(id::text,',' order by id) from public.mapas_cena) end $$;
grant execute on function public.agora_ve(text) to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre: '||q||' igual a antes',public.agora_ve(q) is not distinct from public.antigo(q)) from unnest(array['a','t','m']) q;
select public.chk('mestre vê os 12 arquivos',(select count(*) from public.arquivos where mesa_id=:'T')=12);
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin: '||q||' igual a antes',public.agora_ve(q) is not distinct from public.antigo(q)) from unnest(array['a','t','m']) q;
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador: '||q||' igual a antes',public.agora_ve(q) is not distinct from public.antigo(q)) from unnest(array['a','t','m']) q;
select public.chk('jogador vê só o que está em uso',public.agora_ve('a')='a1,a11,a3,a4,a5,a7,a8');
select public.chk('jogador não vê token oculto nem de outra cena',public.agora_ve('t')='v');
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('estranho: '||q||' vazio',public.agora_ve(q) is null and public.antigo(q) is null) from unnest(array['a','t','m']) q;
-- cópia leve
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador não grava cópia leve de arquivo do mestre',public.erro(format($$insert into storage.objects(bucket_id,name) values ('mesa-arquivos',%L)$$,:'T'||'/e2400000-0000-0000-0000-000000000001-leve'))<>'');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre grava a cópia leve',public.erro(format($$insert into storage.objects(bucket_id,name) values ('mesa-arquivos',%L),('mesa-arquivos',%L)$$,:'T'||'/e2400000-0000-0000-0000-000000000001-leve',:'T'||'/e2400000-0000-0000-0000-000000000002-leve'))='');
select public.chk('mapa não tem cópia leve',public.erro(format($$insert into storage.objects(bucket_id,name) values ('mesa-arquivos',%L)$$,:'T'||'/e2400000-0000-0000-0000-000000000005-leve'))<>'');
select public.chk('nome estranho recusado',public.erro(format($$insert into storage.objects(bucket_id,name) values ('mesa-arquivos',%L)$$,:'T'||'/qualquer-leve'))<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador baixa a leve do token visível',public.ve(:'T'||'/e2400000-0000-0000-0000-000000000001-leve'));
select public.chk('jogador não baixa a leve do token oculto',not public.ve(:'T'||'/e2400000-0000-0000-0000-000000000002-leve'));
delete from storage.objects where name like '%-leve';
select public.chk('jogador não apaga a leve',public.ve(:'T'||'/e2400000-0000-0000-0000-000000000001-leve'));
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('estranho não baixa a leve',not public.ve(:'T'||'/e2400000-0000-0000-0000-000000000001-leve'));
reset role; set role anon; select set_config('request.jwt.claim.sub','',false) \gset
select public.chk('sem login não chama '||f,public.erro('select public.'||f||'()')<>'') from unnest(array['mesas_que_gerencio','cenas_que_gerencio','cenas_que_vejo','arquivos_em_uso']) f;
reset role;
