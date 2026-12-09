-- Etapa 32: PIN do Search For Light (o teste usa um PIN falso: 'pin-de-teste'; o de verdade nunca vai para o repositório).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm13.sql
\set M 'ad000000-0000-0000-0000-000000000001'
\set J 'cd000000-0000-0000-0000-000000000002'
\set C1 'bd000000-0000-0000-0000-000000000001'
\set C2 'bd000000-0000-0000-0000-000000000002'
\set C3 'bd000000-0000-0000-0000-000000000003'
\set PIN 'pin-de-teste'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m13@x','{"nome":"Mestre"}'),(:'J','j13@x','{"nome":"Jogadora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('sem PIN definido: SFL livre', public.erro(format($$insert into public.campanhas(id,nome,mestre_id,sistema) values (%L,'Livre',%L,'sfl')$$, :'C3',:'J'))='');
select public.chk('o site sabe que não há PIN', not public.sfl_tem_pin());
reset role;
select public.sfl_pin_definir(:'PIN') is null as _ \gset
select public.chk('PIN guardado só como hash', (select length(hash)=64 and position(:'PIN' in sal||hash)=0 from public.sfl_pin));
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador não lê o hash do PIN', public.erro($$select * from public.sfl_pin$$) like '%permission denied%');
select public.chk('jogador não define o PIN', public.erro($$select public.sfl_pin_definir('1111')$$) like '%permission denied%');
select public.chk('o site sabe que há PIN', public.sfl_tem_pin());
select public.chk('criar campanha SFL direto é recusado', public.erro(format($$insert into public.campanhas(id,nome,mestre_id,sistema) values (%L,'X',%L,'sfl')$$, :'C1',:'J')) like '%PIN%');
select public.chk('criar campanha de Ordem continua livre', public.erro(format($$insert into public.campanhas(id,nome,mestre_id,sistema) values (%L,'Ordem',%L,'op')$$, :'C1',:'J'))='');
select public.chk('trocar a campanha para SFL direto é recusado', public.erro(format($$update public.campanhas set sistema='sfl' where id=%L$$, :'C1')) like '%PIN%');
select public.chk('PIN errado: não cria', public.criar_campanha_sfl(:'C2','Errada','1234')->>'erro' = 'PIN do Search For Light errado.');
select public.chk('PIN errado: campanha não existe', not exists (select 1 from public.campanhas where id=:'C2'));
select public.chk('PIN certo: cria a campanha SFL', public.criar_campanha_sfl(:'C2','Certa',:'PIN')->>'id' = :'C2');
select public.chk('campanha criada é SFL, em euro, com o mestre como membro', (select sistema='sfl' and mestre_id=:'J' and config->>'moeda'='€' from public.campanhas where id=:'C2') and exists (select 1 from public.campanha_membros where campanha_id=:'C2' and user_id=:'J' and papel='mestre'));
select public.chk('mestre da campanha SFL ainda edita nome e config', public.erro(format($$update public.campanhas set nome='Certa 2', config='{"moeda":"€","x":1}' where id=%L$$, :'C2'))='');
select public.chk('campanha SFL que já existia continua funcionando', public.erro(format($$update public.campanhas set nome='Livre 2' where id=%L$$, :'C3'))='');
select public.chk('trocar para SFL com o PIN certo', public.campanha_para_sfl(:'C1',:'PIN')->>'ok' = 'true');
select public.chk('campanha trocada é SFL', (select sistema from public.campanhas where id=:'C1')='sfl');
select public.chk('a trava fecha de novo depois', public.erro(format($$insert into public.campanhas(nome,mestre_id,sistema) values ('Depois',%L,'sfl')$$, :'J')) like '%PIN%');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('outra conta não troca a campanha de alguém para SFL', public.campanha_para_sfl(:'C3',:'PIN')->>'erro' like 'Só o mestre%');
select public.chk('1ª tentativa errada', public.criar_campanha_sfl(null,'a','0')->>'erro' like '%errado%');
select public.chk('2ª a 5ª tentativa errada', (select bool_and(public.criar_campanha_sfl(null,'a','0')->>'erro' like '%errado%') from generate_series(1,4)));
select public.chk('jogador não lê nem zera as tentativas', public.erro($$delete from public.sfl_pin_erros$$) like '%permission denied%');
select public.chk('6ª tentativa trava por 15 minutos, mesmo com o PIN certo', public.criar_campanha_sfl(null,'a',:'PIN')->>'erro' like '%Espere 15 minutos%');
reset role;
select public.chk('banco guardou as 5 tentativas erradas', (select n from public.sfl_pin_erros where user_id=:'M')=5);
update public.sfl_pin_erros set desde = now() - interval '16 minutes';
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('passados 15 minutos, o PIN certo funciona', public.criar_campanha_sfl(null,'Do mestre',:'PIN') ? 'id');
reset role;
select public.chk('sem login: nada de função', public.erro($$set role anon; select public.criar_campanha_sfl(null,'x','y')$$) like '%permission denied%');
reset role;
