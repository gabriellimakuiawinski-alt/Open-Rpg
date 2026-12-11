-- Etapa 37: sessões da chamada e trava do mês.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm18.sql
\set M 'a1800000-0000-0000-0000-000000000001'
\set J 'c1800000-0000-0000-0000-000000000002'
\set X 'c1800000-0000-0000-0000-000000000004'
\set C 'b1800000-0000-0000-0000-00000000000c'
\set F 'd1800000-0000-0000-0000-00000000000f'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m18@x','{"nome":"M"}'),(:'J','j18@x','{"nome":"J"}'),(:'X','x18@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'M','mestre'),(:'C',:'J','jogador') on conflict do nothing;
insert into public.voz_canais(id,campanha_id,nome,fechado) values (:'F',:'C','Fechado',true);
select id as g from public.voz_canais where campanha_id=:'C' and nome='Geral' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre registra sessão no Geral', public.erro(format($$select public.voz_registrar(%L,'sessMestre01')$$, :'g'))='');
select public.chk('sessão com nome estranho é recusada', public.erro(format($$select public.voz_registrar(%L,'../x')$$, :'g'))<>'');
select public.chk('dono da sessão', public.voz_dono('sessMestre01')=:'g');
select public.chk('ninguém lê a tabela direto', public.erro('select * from public.voz_sessoes')<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('J não é dono da sessão do mestre', public.voz_dono('sessMestre01') is null);
select public.chk('J não usa a sessão do mestre como sua', public.erro(format($$select public.voz_registrar(%L,'sessMestre01')$$, :'g'))<>'');
select public.chk('J registra a sua', public.erro(format($$select public.voz_registrar(%L,'sessJogador1')$$, :'g'))='');
select public.chk('J puxa o mestre (mesmo canal)', public.voz_pode_puxar('sessJogador1','sessMestre01'));
select public.chk('J não entra no fechado', public.erro(format($$select public.voz_registrar(%L,'sessJogador2')$$, :'F')) like '%não pode entrar%');
select public.chk('J registra outra', public.erro(format($$select public.voz_registrar(%L,'sessJogador3')$$, :'g'))='');
select public.chk('J só tem uma sessão', public.voz_dono('sessJogador1') is null);
select public.chk('ping soma o uso', (public.voz_ping('sessJogador3',9,0,0)->>'gb')::numeric >= 0);
select public.chk('ping de sessão de outro é recusado', public.erro($$select public.voz_ping('sessMestre01',1,0,0)$$) like '%encerrada%');
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('de fora não registra', public.erro(format($$select public.voz_registrar(%L,'sessFora0001')$$, :'g')) like '%não pode entrar%');
select public.chk('de fora não puxa', not public.voz_pode_puxar('sessJogador3','sessMestre01'));
reset role;
update public.voz_sessoes set visto_em=now()-interval '10 minutes' where sessao='sessMestre01';
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('sessão parada há 10 min não é puxada', not public.voz_pode_puxar('sessJogador3','sessMestre01'));
reset role;
insert into public.voz_uso(mes,gb) values (date_trunc('month',now())::date, 801) on conflict (mes) do update set gb=801;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('passou de 800 GB: ninguém entra', public.erro(format($$select public.voz_registrar(%L,'sessMestre02')$$, :'g')) like '%limite grátis%');
select public.chk('uso do mês visível', (public.voz_uso_mes()->>'gb')::numeric=801);
select public.chk('ninguém mexe no uso direto', public.erro('update public.voz_uso set gb=0')<>'');
select public.chk('sair funciona', public.erro($$select public.voz_sair('sessMestre01')$$)='');
select public.chk('sair apaga a sessão', public.voz_dono('sessMestre01') is null);
reset role;
set role anon;
select public.chk('anon não registra', public.erro(format($$select public.voz_registrar(%L,'sessAnon0001')$$, :'g'))<>'');
reset role;
