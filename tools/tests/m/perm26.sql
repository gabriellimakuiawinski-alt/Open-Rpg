-- Etapa 46: mapa da cidade e ações do SFL só em campanha Search For Light.
\set M 'ad000000-0000-0000-0000-000000000001'
\set J 'cd000000-0000-0000-0000-000000000002'
\set S 'bd000000-0000-0000-0000-000000000001'
\set O 'bd000000-0000-0000-0000-000000000002'
\set T 'bd000000-0000-0000-0000-000000000003'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m26@x','{"nome":"Mestre"}'),(:'J','j26@x','{"nome":"Jogador"}');
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'S','SFL',:'M','sfl'),(:'O','Ordem',:'M','op'),(:'T','Treta',:'M','treta');
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'S',:'J','jogador'),(:'O',:'J','jogador');
insert into public.cidade_jogador(campanha_id,dados) values (:'O','{"antigo":1}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre grava o mapa na campanha SFL', public.erro(format('insert into public.%I(campanha_id) values (%L)', t, :'S'))='') from unnest(array['cidade_mapa','cidade_jogador','cidade_grupo']) t;
select public.chk('mestre não grava '||t||' em Ordem', public.erro(format('insert into public.%I(campanha_id) values (%L)', t, :'O')) like '%row-level security%') from unnest(array['cidade_mapa','cidade_grupo']) t;
select public.chk('mestre não grava '||t||' em Cai pra Treta!', public.erro(format('insert into public.%I(campanha_id) values (%L)', t, :'T')) like '%row-level security%') from unnest(array['cidade_mapa','cidade_jogador','cidade_grupo']) t;
select public.chk('cenário da cidade fora do SFL é recusado', public.erro(format($$insert into public.cidade_cenarios(campanha_id,nome,dados) values (%L,'x','{}')$$, :'T')) like '%row-level security%');
select public.chk('ação do SFL fora do SFL é recusada', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo) values (%L,'teste')$$, :'O')) like '%row-level security%');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador vê o mapa da campanha SFL', (select count(*)=1 from public.cidade_jogador where campanha_id=:'S'));
select public.chk('jogador não vê mapa antigo em Ordem', (select count(*)=0 from public.cidade_jogador where campanha_id=:'O'));
reset role;
update public.campanhas set sistema='modular' where id=:'S';
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('trocou de sistema: o mapa some até para o mestre', (select count(*)=0 from public.cidade_mapa));
reset role;
select public.chk('mas continua guardado', (select count(*)=1 from public.cidade_mapa where campanha_id=:'S'));
select public.chk('anon não chama c_sfl', not has_function_privilege('anon','public.c_sfl(uuid)','execute'));
