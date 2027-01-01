-- Etapa 49: veículos do SFL (sfl_veiculo) e base só do mestre.
\set M 'a2900000-0000-0000-0000-000000000001'
\set J 'a2900000-0000-0000-0000-000000000002'
\set K 'a2900000-0000-0000-0000-000000000003'
\set A 'a2900000-0000-0000-0000-000000000004'
\set F 'a2900000-0000-0000-0000-000000000005'
\set C 'b2900000-0000-0000-0000-000000000001'
\set FJ 'c2900000-0000-0000-0000-000000000001'
\set FK 'c2900000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m29@x','{"nome":"M"}'),(:'J','j29@x','{"nome":"J"}'),(:'K','k29@x','{"nome":"K"}'),(:'A','a29@x','{"nome":"A"}'),(:'F','f29@x','{"nome":"F"}');
insert into public.campanhas(id,nome,mestre_id,sistema,config) values (:'C','SFL 29',:'M','sfl','{"sfl":{"base":{"comida":3},"veiculos":[{"id":"v0","n":"Van","int":24,"intMax":24,"tq":1,"tqMax":5},{"id":"v1","n":"Moto","int":12,"intMax":12,"tq":2,"tqMax":3}]}}');
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'J','jogador'),(:'C',:'K','jogador'),(:'C',:'A','admin');
insert into public.personagens(id,user_id,campanha_id,nome,dados) values (:'FJ',:'J',:'C','Jota','{}'),(:'FK',:'K',:'C','Ká','{}');
create or replace function public.vv(k text) returns text language sql security definer as $$ select config->'sfl'->'veiculos'->1->>k from public.campanhas where nome='SFL 29' $$;
grant execute on function public.vv(text) to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.erro(format('update public.campanhas set config=''{}'' where id=%L',:'C')) as x \gset
select public.chk('jogador não muda a base',(select config->'sfl'->'base'->>'comida'='3' from public.campanhas where id=:'C'));
select public.chk('jogador lê a base',(select count(*)=1 from public.campanhas where id=:'C'));
select public.chk('jogador pega o volante',public.erro(format('select public.sfl_veiculo(%L,''v1'',%L)',:'C',jsonb_build_object('cond',:'FJ')))='' and public.vv('condN')='Jota');
select public.chk('colisão tira Integridade',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":-5,"tq":-1,"est":4}'')',:'C'))='' and public.vv('int')='7' and public.vv('tq')='1' and public.vv('est')='4');
select public.chk('Integridade não passa do máximo',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":8}'')',:'C'))='' and public.vv('int')='12');
select public.chk('jogador não enche o tanque de uma vez',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"tq":3}'')',:'C')) like '%não permitido%');
select public.chk('jogador não conserta tudo de uma vez',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":20}'')',:'C')) like '%não permitido%');
select public.chk('não dirige com a ficha dos outros',public.erro(format('select public.sfl_veiculo(%L,''v0'',%L)',:'C',jsonb_build_object('cond',:'FK'))) like '%não pode pegar%');
select public.chk('veículo que não existe',public.erro(format('select public.sfl_veiculo(%L,''zz'',''{"int":-1}'')',:'C')) like '%não encontrado%');
select public.chk('efeito inválido',public.erro(format('select public.sfl_veiculo(%L,''v1'',''[]'')',:'C')) like '%inválido%');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador não toma o volante',public.erro(format('select public.sfl_veiculo(%L,''v1'',%L)',:'C',jsonb_build_object('cond',:'FK'))) like '%no volante%');
select public.chk('outro jogador não tira o motorista',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"cond":""}'')',:'C')) like '%no volante%');
select public.chk('outro jogador não bate o carro alheio',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":-3}'')',:'C')) like '%no volante%');
select public.chk('outro jogador pode consertar',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":1}'')',:'C'))='');
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin sem ficha não mexe',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":-1}'')',:'C')) like '%Sem permissão%');
select public.erro(format('update public.campanhas set config=''{}'' where id=%L',:'C')) as x \gset
select public.chk('admin não muda a base',(select config->'sfl'->'base'->>'comida'='3' from public.campanhas where id=:'C'));
select set_config('request.jwt.claim.sub',:'F',false) \gset
select public.chk('de fora não mexe',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":-1}'')',:'C')) like '%Sem permissão%');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre tira o motorista e enche o tanque',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"cond":"","tq":9}'')',:'C'))='' and public.vv('cond')='' and public.vv('tq')='3' and public.vv('est')='0');
select public.chk('o outro veículo e a base não mudaram',(select config->'sfl'->'veiculos'->0->>'int'='24' and config->'sfl'->'base'='{"comida":3}' from public.campanhas where id=:'C'));
reset role; set role anon;
select public.chk('sem login não chama',public.erro(format('select public.sfl_veiculo(%L,''v1'',''{"int":-1}'')',:'C')) like '%permission denied%');
