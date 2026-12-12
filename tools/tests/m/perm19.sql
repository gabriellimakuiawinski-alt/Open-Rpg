-- Etapa 38: poderes do mestre na chamada.
\set M 'a1900000-0000-0000-0000-000000000001'
\set A 'c1900000-0000-0000-0000-000000000002'
\set J 'c1900000-0000-0000-0000-000000000003'
\set X 'c1900000-0000-0000-0000-000000000004'
\set C 'b1900000-0000-0000-0000-00000000000c'
\set F 'd1900000-0000-0000-0000-00000000000f'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m19@x','{"nome":"M"}'),(:'A','a19@x','{"nome":"A"}'),(:'J','j19@x','{"nome":"J"}'),(:'X','x19@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'M','mestre'),(:'C',:'A','admin'),(:'C',:'J','jogador') on conflict do nothing;
insert into public.voz_canais(id,campanha_id,nome,fechado) values (:'F',:'C','Fechado',true);
select id as g from public.voz_canais where campanha_id=:'C' and nome='Geral' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre silencia J', public.erro(format($$insert into public.voz_mudos(campanha_id,user_id) values (%L,%L)$$, :'C', :'J'))='');
select public.chk('mestre não se silencia', public.erro(format($$insert into public.voz_mudos(campanha_id,user_id) values (%L,%L)$$, :'C', :'M'))<>'');
select public.chk('mestre move J para o Geral', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao,canal_id) values (%L,%L,'mover',%L)$$, :'C', :'J', :'g'))='');
select public.chk('não move J para canal fechado sem ele', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao,canal_id) values (%L,%L,'mover',%L)$$, :'C', :'J', :'F')) like '%não serve%');
select public.chk('ação desconhecida recusada', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao) values (%L,%L,'banir')$$, :'C', :'J'))<>'');
select public.chk('"por" é quem fez', (select bool_and(por=:'M') from public.voz_comandos));
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin tira J', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao) values (%L,%L,'tirar')$$, :'C', :'J'))='');
select public.chk('admin não silencia o mestre', public.erro(format($$insert into public.voz_mudos(campanha_id,user_id) values (%L,%L)$$, :'C', :'M'))<>'');
select public.chk('admin não tira o mestre', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao) values (%L,%L,'tirar')$$, :'C', :'M'))<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('J vê que está silenciado', (select count(*) from public.voz_mudos where user_id=:'J')=1);
select public.chk('J lê os comandos dele', (select count(*) from public.voz_comandos)=2);
select public.chk('J não silencia ninguém', public.erro(format($$insert into public.voz_mudos(campanha_id,user_id) values (%L,%L)$$, :'C', :'A'))<>'');
select public.chk('J não manda comando', public.erro(format($$insert into public.voz_comandos(campanha_id,alvo,acao) values (%L,%L,'tirar')$$, :'C', :'A'))<>'');
select public.erro(format($$delete from public.voz_mudos where user_id=%L$$, :'J')) as r \gset
select public.chk('J não se libera sozinho', (select count(*) from public.voz_mudos where user_id=:'J')=1);
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('de fora não vê silenciados', (select count(*) from public.voz_mudos)=0);
select public.chk('de fora não vê comandos', (select count(*) from public.voz_comandos)=0);
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre libera J', public.erro(format($$delete from public.voz_mudos where user_id=%L$$, :'J'))='');
select public.chk('liberado', (select count(*) from public.voz_mudos)=0);
reset role;
