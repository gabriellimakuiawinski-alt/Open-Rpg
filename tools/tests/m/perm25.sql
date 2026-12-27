-- Etapa 45: Cai pra Treta! (sistema liberado e travas do mestre na ficha).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm25.sql
\set M 'ad000000-0000-0000-0000-000000000001'
\set J 'cd000000-0000-0000-0000-000000000002'
\set C 'bd000000-0000-0000-0000-000000000001'
\set O 'bd000000-0000-0000-0000-000000000002'
\set F 'fd000000-0000-0000-0000-000000000001'
\set G 'fd000000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m25@x','{"nome":"Mestre"}'),(:'J','j25@x','{"nome":"Jogador"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('campanha treta criada sem PIN', public.erro(format($$insert into public.campanhas(id,nome,mestre_id,sistema) values (%L,'Treta',%L,'treta')$$, :'C',:'M'))='');
select public.chk('campanha de Ordem continua', public.erro(format($$insert into public.campanhas(id,nome,mestre_id,sistema) values (%L,'Ordem',%L,'op')$$, :'O',:'M'))='');
select public.chk('sistema desconhecido recusado', public.erro(format($$update public.campanhas set sistema='xyz' where id=%L$$, :'O'))<>'');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'J','jogador'),(:'O',:'J','jogador');
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
insert into public.personagens(id,user_id,campanha_id,nome,dados) values (:'F',:'J',:'C','Zé','{"treta":{"estagio":4,"peMestre":50,"arq":"cdf"}}');
select public.chk('jogador não nasce com estágio nem PE do mestre', (select dados->'treta' = '{"arq":"cdf"}'::jsonb from public.personagens where id=:'F'));
update public.personagens set dados='{"treta":{"estagio":2,"ptsMestre":9,"arq":"marrento"}}' where id=:'F';
select public.chk('jogador muda o arquétipo, não o estágio nem os pontos', (select dados->'treta' = '{"arq":"marrento"}'::jsonb from public.personagens where id=:'F'));
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.personagens set dados='{"treta":{"estagio":3,"peMestre":2,"arq":"marrento"}}' where id=:'F';
select public.chk('mestre sobe o estágio e dá PE', (select dados->'treta'->>'estagio'='3' and dados->'treta'->>'peMestre'='2' from public.personagens where id=:'F'));
select set_config('request.jwt.claim.sub',:'J',false) \gset
update public.personagens set dados='{"treta":{"arq":"gostosao"}}' where id=:'F';
select public.chk('jogador com ficha antiga não derruba o estágio', (select dados->'treta'->>'estagio'='3' and dados->'treta'->>'arq'='gostosao' from public.personagens where id=:'F'));
update public.personagens set dados='{}' where id=:'F';
select public.chk('ficha enviada sem os dados mantém o que é do mestre', (select dados->'treta'->>'estagio'='3' from public.personagens where id=:'F'));
insert into public.personagens(id,user_id,campanha_id,nome,dados) values (:'G',:'J',:'O','Agente','{"treta":{"estagio":4}}');
select public.chk('fora do sistema a trava não mexe', (select dados->'treta'->>'estagio'='4' from public.personagens where id=:'G'));
select public.chk('ninguém chama a trava pela API', public.erro('select public.treta_travas()') like '%permission denied%');
reset role;
\i schema_etapa45_treta.sql
select public.chk('etapa 45 roda de novo sem erro', (select count(*)=1 from pg_trigger where tgname='treta_travas'));
\i schema_etapa45_treta_desfazer.sql
select public.chk('desfazer volta para Modular', (select sistema='modular' from public.campanhas where id=:'C'));
