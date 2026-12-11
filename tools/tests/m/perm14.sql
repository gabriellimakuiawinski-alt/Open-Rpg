-- Etapa 33: o histórico da mesa marca o que veio do conector do Claude.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm14.sql
\set M 'ae000000-0000-0000-0000-000000000001'
\set C 'be000000-0000-0000-0000-00000000000c'
\set MS 'ce000000-0000-0000-0000-00000000000d'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m14@x','{"nome":"Mestre"}');
update public.profiles set nome='Mestre' where id=:'M';
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
select public.chk('mestre cria a mesa', public.erro(format($$insert into public.mesas(id,campanha_id,nome,mestre_id) values (%L,%L,'Mesa',%L)$$, :'MS', :'C', :'M'))='');
select public.chk('o histórico anota normalmente (sem conector)', exists (select 1 from public.mesa_historico where mesa_id=:'MS' and quem='Mestre'));
select set_config('request.jwt.claims', '{"sub":"'||:'M'||'","role":"authenticated","client_id":"abc-123"}', false) \gset
insert into public.cenas(mesa_id,nome,ordem) values (:'MS','Pelo conector',0);
select public.chk('com client_id no token, o nome ganha "(pelo conector)"', exists (select 1 from public.mesa_historico where mesa_id=:'MS' and quem='Mestre (pelo conector)' and texto like '%Pelo conector%'));
select set_config('request.jwt.claims', '{"sub":"'||:'M'||'","role":"authenticated"}', false) \gset
insert into public.cenas(mesa_id,nome,ordem) values (:'MS','No site',1);
select public.chk('sem client_id, o nome fica como era', exists (select 1 from public.mesa_historico where mesa_id=:'MS' and quem='Mestre' and texto like '%No site%'));
select public.chk('ninguém chama historico_anota direto', public.erro(format($$select public.historico_anota(%L,'x',false)$$, :'MS')) like '%permission denied%');
