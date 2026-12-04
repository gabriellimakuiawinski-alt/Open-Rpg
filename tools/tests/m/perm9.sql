-- Etapa 24: histórico da mesa (gatilhos anotam; jogador só vê o que não é segredo; ninguém grava pela API).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm9.sql
\set M 'a9000000-0000-0000-0000-000000000001'
\set J 'c9000000-0000-0000-0000-000000000003'
\set C '99000000-0000-0000-0000-000000000009'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m9@x','{"nome":"Mestre Nove"}'),(:'J','j9@x','{"nome":"Jogadora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp9',:'M');
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa9',:'M',:'C');
reset role;
select id as mesa from public.mesas where campanha_id=:'C' \gset
select codigo as cod from public.campanhas where id=:'C' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.cenas(mesa_id,nome) values (:'mesa','Porão'),(:'mesa','Igreja');
reset role;
select id as cporao from public.cenas where nome='Porão' and mesa_id=:'mesa' \gset
select id as cigreja from public.cenas where nome='Igreja' and mesa_id=:'mesa' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.ativar_cena(:'cporao') is null as _ \gset
insert into public.tokens(cena_id,nome,x,y,oculto,criado_por) values (:'cporao','Cultista',0,0,true,:'M'),(:'cporao','Rato',50,0,false,:'M');
update public.tokens set oculto=false where nome='Cultista';
delete from public.tokens where nome='Rato';
delete from public.cenas where id=:'cigreja';
reset role;

select public.chk('jogadora entrou (via campanha) foi anotado', exists(select 1 from public.mesa_historico where mesa_id=:'mesa' and texto='Jogadora entrou na mesa'));
select public.chk('mostrar a cena foi anotado com o nome', exists(select 1 from public.mesa_historico where texto='mostrou a cena "Porão" aos jogadores' and quem='Mestre Nove' and not so_gerir));
select public.chk('criar cena é só do mestre', (select bool_and(so_gerir) from public.mesa_historico where texto like 'criou a cena%'));
select public.chk('pôr token escondido é só do mestre', (select so_gerir from public.mesa_historico where texto='pôs o token "Cultista"'));
select public.chk('revelar token é público', exists(select 1 from public.mesa_historico where texto='revelou o token "Cultista"' and not so_gerir));
select public.chk('tirar token anotado', exists(select 1 from public.mesa_historico where texto='tirou o token "Rato"'));
select public.chk('apagar cena anotado sem anotar os tokens dela um por um', exists(select 1 from public.mesa_historico where texto='apagou a cena "Igreja"'));

set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogadora vê as entradas públicas', (select count(*) from public.mesa_historico where mesa_id=:'mesa')>=3);
select public.chk('jogadora não vê segredos (cenas novas, token escondido)', not exists(select 1 from public.mesa_historico where so_gerir));
select public.chk('jogadora não grava no histórico', public.erro(format($$insert into public.mesa_historico(mesa_id,texto) values (%L,'falso')$$, :'mesa')) like '%permission denied%');
select public.chk('jogadora não apaga o histórico', public.erro(format($$delete from public.mesa_historico where mesa_id=%L$$, :'mesa')) like '%permission denied%');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre vê tudo, inclusive segredos', exists(select 1 from public.mesa_historico where so_gerir and mesa_id=:'mesa'));
select public.chk('mestre também não apaga pela API', public.erro(format($$delete from public.mesa_historico where mesa_id=%L$$, :'mesa')) like '%permission denied%');
reset role;
-- guarda só as 500 mais novas
do $$ declare i int; m uuid; begin select id into m from public.mesas where nome='Mesa9'; for i in 1..520 loop perform public.historico_anota(m,'teste '||i,false); end loop; end $$;
select public.chk('guarda só as 500 mais novas', (select count(*) from public.mesa_historico where mesa_id=:'mesa')=500 and exists(select 1 from public.mesa_historico where texto='teste 520'));
-- apagar a mesa apaga tudo sem erro
select public.erro(format($$delete from public.mesas where id=%L$$, :'mesa')) as e \gset
select public.chk('apagar a mesa não dá erro por causa do histórico', :'e'='') ;
\echo [:e]
