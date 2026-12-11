-- Etapa 34: mestre da campanha gere a mesa ligada a ela; subpastas; uma mesa por campanha.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm15.sql
\set M 'af000000-0000-0000-0000-000000000001'
\set J 'cf000000-0000-0000-0000-000000000002'
\set C 'bf000000-0000-0000-0000-00000000000c'
\set MS 'df000000-0000-0000-0000-00000000000d'
\set P1 'ef000000-0000-0000-0000-000000000001'
\set P2 'ef000000-0000-0000-0000-000000000002'
\set P3 'ef000000-0000-0000-0000-000000000003'
\set PX 'ef000000-0000-0000-0000-000000000004'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m15@x','{"nome":"Mestre"}'),(:'J','j15@x','{"nome":"Jogadora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
-- a mesa é criada por OUTRA conta (J), mas ligada à campanha do mestre: o mestre da campanha ainda gere
reset role; insert into public.mesas(id,nome,mestre_id,campanha_id) values (:'MS','Mesa',:'J',:'C');
insert into public.membros(mesa_id,user_id,papel) values (:'MS',:'J','mestre') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre da campanha gere a mesa', public.pode_gerir(:'MS'));
select public.chk('mestre da campanha cria pasta', public.erro(format($$insert into public.pastas(id,mesa_id,tipo,nome) values (%L,%L,'chr','NPCs')$$, :'P1', :'MS'))='');
select public.chk('subpasta dentro de pasta', public.erro(format($$insert into public.pastas(id,mesa_id,tipo,nome,pai_id) values (%L,%L,'chr','Sobreviventes',%L)$$, :'P2', :'MS', :'P1'))='');
select public.chk('sub-subpasta', public.erro(format($$insert into public.pastas(id,mesa_id,tipo,nome,pai_id) values (%L,%L,'chr','Andres',%L)$$, :'P3', :'MS', :'P2'))='');
select public.chk('pasta não vira filha dela mesma', public.erro(format($$update public.pastas set pai_id=id where id=%L$$, :'P1')) like '%dentro dela mesma%');
select public.chk('ciclo é recusado', public.erro(format($$update public.pastas set pai_id=%L where id=%L$$, :'P3', :'P1')) like '%dentro%');
select public.chk('pasta-mãe de outro tipo é recusada', public.erro(format($$insert into public.pastas(id,mesa_id,tipo,nome,pai_id) values (%L,%L,'mapa','X',%L)$$, :'PX', :'MS', :'P1')) like '%mesmo tipo%');
select public.chk('mestre cria cena na mesa', public.erro(format($$insert into public.cenas(mesa_id,nome,ordem) values (%L,'Cena',0)$$, :'MS'))='');
select public.erro(format($$delete from public.pastas where id=%L$$, :'P1')) as r \gset
select public.chk('apagar a pasta-mãe funciona', :'r'='');
select public.chk('as filhas ficam soltas', (select pai_id is null from public.pastas where id=:'P2'));
select public.chk('segunda mesa na mesma campanha é recusada', public.erro(format($$insert into public.mesas(nome,mestre_id,campanha_id) values ('Outra',%L,%L)$$, :'M', :'C')) like '%mesas_uma_por_campanha%');
select public.chk('mesa sem campanha continua livre', public.erro(format($$insert into public.mesas(nome,mestre_id) values ('Solta 1',%L),('Solta 2',%L)$$, :'M', :'M'))='');
select set_config('request.jwt.claim.sub','cf000000-0000-0000-0000-0000000000ff',false) \gset
select public.chk('estranho não gere a mesa', not public.pode_gerir(:'MS'));
