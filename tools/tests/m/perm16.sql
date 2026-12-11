-- Etapa 35: foto da conta e apelido por campanha.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm16.sql
\set M 'a1600000-0000-0000-0000-000000000001'
\set J 'c1600000-0000-0000-0000-000000000002'
\set X 'c1600000-0000-0000-0000-000000000003'
\set C 'b1600000-0000-0000-0000-00000000000c'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m16@x','{"nome":"Mestre"}'),(:'J','j16@x','{"nome":"Jogadora"}'),(:'X','x16@x','{"nome":"Fora"}');
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'M','mestre'),(:'C',:'J','jogador') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('troca o próprio nome', public.erro(format($$update public.profiles set nome='  Nova  ' where id=%L$$, :'J'))='');
select public.chk('nome sem espaços nas pontas', (select nome from public.profiles where id=:'J')='Nova');
select public.chk('foto na própria pasta', public.erro(format($$update public.profiles set foto=%L where id=%L$$, :'J'||'/f1.webp', :'J'))='');
select public.chk('foto de outra pasta é recusada', public.erro(format($$update public.profiles set foto=%L where id=%L$$, :'M'||'/f1.webp', :'J')) like '%foto inválida%');
select public.chk('foto com ../ é recusada', public.erro(format($$update public.profiles set foto=%L where id=%L$$, :'J'||'/../x.webp', :'J')) like '%foto inválida%');
select public.chk('não muda o perfil de outro', (select count(*) from (select 1) s where public.erro(format($$update public.profiles set nome='Hack' where id=%L$$, :'M'))='') = 1 and (select nome from public.profiles where id=:'M')<>'Hack');
select public.chk('envia foto na própria pasta', public.erro(format($$insert into storage.objects(bucket_id,name) values ('avatares',%L)$$, :'J'||'/f1.webp'))='');
select public.chk('não envia foto na pasta de outro', public.erro(format($$insert into storage.objects(bucket_id,name) values ('avatares',%L)$$, :'M'||'/f1.webp'))<>'');
select public.chk('define o próprio apelido', public.definir_apelido(:'C','  Dudu   o   Atirador ')='Dudu o Atirador');
select public.chk('apelido gravado', (select apelido from public.campanha_membros where campanha_id=:'C' and user_id=:'J')='Dudu o Atirador');
select public.chk('apelido vazio volta ao nome', public.definir_apelido(:'C','   ') is null);
select public.chk('apelido corta em 32', length(public.definir_apelido(:'C',repeat('a',50)))=32);
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.erro(format($$update public.campanha_membros set apelido='Bobo' where campanha_id=%L and user_id=%L$$, :'C', :'J')) as r \gset
select public.chk('mestre não muda o apelido de outro', (select apelido from public.campanha_membros where campanha_id=:'C' and user_id=:'J')=repeat('a',32));
select public.chk('mestre ainda muda o papel', public.erro(format($$update public.campanha_membros set papel='admin' where campanha_id=%L and user_id=%L$$, :'C', :'J'))='');
select public.chk('papel virou admin', (select papel from public.campanha_membros where campanha_id=:'C' and user_id=:'J')='admin');
select public.chk('mestre vê a foto da jogadora', (select foto from public.profiles where id=:'J')=:'J'||'/f1.webp');
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('quem não é da campanha não põe apelido', public.erro(format($$select public.definir_apelido(%L,'x')$$, :'C')) like '%não está nesta campanha%');
reset role;
set role anon;
select public.chk('anon não chama definir_apelido', public.erro(format($$select public.definir_apelido(%L,'x')$$, :'C'))<>'');
reset role;
