-- Etapa 22: limites de tamanho e de ritmo.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm8.sql
\set M 'a8000000-0000-0000-0000-000000000001'
\set J 'c8000000-0000-0000-0000-000000000003'
\set C '98000000-0000-0000-0000-000000000009'
\set FJ '48000000-0000-0000-0000-000000000001'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
-- devolve a mensagem de erro (ou '' se deu certo)
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m8@x','{"nome":"Mestre"}'),(:'J','j8@x','{"nome":"Jog"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp8',:'M');
reset role;
select codigo as cod from public.campanhas where id=:'C' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
insert into public.personagens(id,user_id,campanha_id,nome,dados) values (:'FJ',:'J',:'C','Heroi','{"docs":[]}');

-- tamanho
select public.chk('ficha normal salva', public.erro($$update public.personagens set dados=jsonb_build_object('docs',jsonb_build_array(repeat('x',400000))) where id='48000000-0000-0000-0000-000000000001'$$)='');
select public.erro($$update public.personagens set dados=jsonb_build_object('docs',jsonb_build_array(repeat('x',11000000))) where id='48000000-0000-0000-0000-000000000001'$$) as msg \gset
select public.chk('ficha de 11 MB é recusada', :'msg' like 'Não salvei: a ficha ficou grande demais%');
select public.chk('mensagem diz o tamanho e dá a dica', :'msg' like '%10.5 MB de no máximo 10.0 MB%Documentos%' or :'msg' like '%MB de no máximo%Documentos%');
select public.chk('ficha recusada não mudou', (select octet_length(dados::text) < 500000 from public.personagens where id=:'FJ'));
select public.chk('nome com 301 letras é recusado', public.erro($$update public.personagens set nome=repeat('a',301) where id='48000000-0000-0000-0000-000000000001'$$) like 'Não salvei: a ficha%letras%');
select public.chk('nome com 300 letras passa', public.erro($$update public.personagens set nome=repeat('a',300) where id='48000000-0000-0000-0000-000000000001'$$)='');
reset role;
select id as mesa from public.mesas limit 0 \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa8',:'M',:'C');
select id as mesa from public.mesas where campanha_id=:'C' \gset
select public.chk('anotação do mestre de 300 KB é recusada', public.erro(format($$insert into public.notas(mesa_id,texto) values (%L, repeat('n',300000))$$, :'mesa')) like 'Não salvei: a anotação%');
select public.chk('anotação do mestre normal passa', public.erro(format($$insert into public.notas(mesa_id,texto) values (%L, 'Pista no porão')$$, :'mesa'))='');
reset role;

-- ritmo: 600 gravações por minuto na ficha passam, a 601ª não
delete from public.limite_uso;
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
create or replace function pg_temp.bate(n int) returns text language plpgsql as $$
declare c int := 0; begin
  for k in 1..n loop c := k; update public.personagens set nome='H'||k where id='48000000-0000-0000-0000-000000000001'; end loop; return '';
exception when others then return 'parou em '||c||': '||sqlerrm; end $$;
select public.chk('600 gravações no mesmo minuto passam', pg_temp.bate(599)='');
select pg_temp.bate(5) as r \gset
select public.chk('a 601ª gravação no mesmo minuto é recusada com aviso', :'r' like 'parou em 2: Muitas alterações em pouco tempo%');
reset role;
-- outra conta não é afetada
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('o limite é por conta: o mestre ainda grava', public.erro($$update public.personagens set dados=dados where id='48000000-0000-0000-0000-000000000001'$$)='');
reset role;
-- passou o minuto: volta a gravar
update public.limite_uso set janela=now()-interval '2 minutes';
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('depois de um minuto volta a gravar', public.erro($$update public.personagens set nome='Heroi' where id='48000000-0000-0000-0000-000000000001'$$)='');
select public.chk('ninguém lê a tabela de contagem pela API', public.erro($$select * from public.limite_uso$$) like '%permission denied%');
reset role;
-- gravação interna (sem conta logada) não conta
select set_config('request.jwt.claim.sub','',false) \gset
select public.chk('gravação do sistema (sem conta) não é limitada', public.erro($$update public.personagens set nome='Heroi' where id='48000000-0000-0000-0000-000000000001'$$)='');
