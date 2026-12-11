-- Etapa 36: canais de voz da campanha.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm17.sql
\set M 'a1700000-0000-0000-0000-000000000001'
\set J 'c1700000-0000-0000-0000-000000000002'
\set K 'c1700000-0000-0000-0000-000000000003'
\set X 'c1700000-0000-0000-0000-000000000004'
\set C 'b1700000-0000-0000-0000-00000000000c'
\set F 'd1700000-0000-0000-0000-00000000000f'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m17@x','{"nome":"Mestre"}'),(:'J','j17@x','{"nome":"J"}'),(:'K','k17@x','{"nome":"K"}'),(:'X','x17@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp',:'M','op');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'M','mestre'),(:'C',:'J','jogador'),(:'C',:'K','admin') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('campanha nova nasce com o Geral', (select count(*) from public.voz_canais where campanha_id=:'C' and nome='Geral')=1);
select public.chk('mestre cria canal fechado', public.erro(format($$insert into public.voz_canais(id,campanha_id,nome,ordem,fechado,permitidos) values (%L,%L,'  Sala   secreta ',1,true,%L)$$, :'F', :'C', '{'||:'J'||','||:'X'||'}'))='');
select public.chk('nome limpo', (select nome from public.voz_canais where id=:'F')='Sala secreta');
select public.chk('quem não é da campanha sai dos permitidos', (select permitidos from public.voz_canais where id=:'F')=array[:'J'::uuid]);
select public.chk('nome vazio é recusado', public.erro(format($$insert into public.voz_canais(campanha_id,nome) values (%L,'   ')$$, :'C')) like '%nome%');
select public.chk('mestre pode entrar no fechado', public.voz_pode(:'F'));
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador permitido vê o fechado', (select count(*) from public.voz_canais where campanha_id=:'C')=2);
select public.chk('jogador permitido entra', public.voz_pode(:'F'));
select public.chk('jogador não cria canal', public.erro(format($$insert into public.voz_canais(campanha_id,nome) values (%L,'Meu')$$, :'C'))<>'');
select public.erro(format($$update public.voz_canais set nome='Hack' where id=%L$$, :'F')) as r \gset
select public.erro(format($$delete from public.voz_canais where id=%L$$, :'F')) as r \gset
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('jogador não renomeia nem apaga', (select nome from public.voz_canais where id=:'F')='Sala secreta');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('admin fora da lista não vê o fechado', (select count(*) from public.voz_canais where campanha_id=:'C')=1);
select public.chk('admin fora da lista não entra', not public.voz_pode(:'F'));
select public.chk('admin entra no Geral', public.voz_pode((select id from public.voz_canais where campanha_id=:'C' and nome='Geral')));
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('de fora não vê canais', (select count(*) from public.voz_canais where campanha_id=:'C')=0);
select public.chk('de fora não entra no Geral', not public.voz_pode((select v.id from public.voz_canais v where v.campanha_id=:'C' and v.nome='Geral' limit 1)) );
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre renomeia', public.erro(format($$update public.voz_canais set nome='Particular' where id=%L$$, :'F'))='');
select public.chk('canal não muda de campanha', public.erro(format($$update public.voz_canais set campanha_id=gen_random_uuid() where id=%L$$, :'F'))<>'');
select public.chk('limite de 20 canais', public.erro(format($$insert into public.voz_canais(campanha_id,nome) select %L,'c'||g from generate_series(1,19) g$$, :'C')) like '%20 canais%');
select public.chk('mestre apaga', public.erro(format($$delete from public.voz_canais where id=%L$$, :'F'))='');
reset role;
create or replace function public.rt_le(t text) returns boolean language plpgsql as $$
begin perform set_config('realtime.topic', t, true); return exists (select 1 from realtime.messages); end $$;
create or replace function public.rt_envia(t text, ext text default 'presence') returns boolean language plpgsql as $$
begin perform set_config('realtime.topic', t, true);
  insert into realtime.messages(topic, extension, event, payload) values (t, ext, 'x', '{}'); return true;
exception when others then return false; end $$;
grant execute on function public.rt_le(text), public.rt_envia(text, text) to authenticated;
insert into realtime.messages(topic, extension, event, payload) values ('voz:'||:'C', 'broadcast', 'x', '{}');
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador lê o canal voz: da campanha', public.rt_le('voz:'||:'C'));
select public.chk('jogador envia presença no voz:', public.rt_envia('voz:'||:'C'));
select public.chk('jogador não envia postgres_changes', not public.rt_envia('voz:'||:'C','postgres_changes'));
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('de fora não lê o voz:', not public.rt_le('voz:'||:'C'));
select public.chk('de fora não envia no voz:', not public.rt_envia('voz:'||:'C'));
reset role;
set role anon;
select public.chk('anon não chama voz_pode', public.erro(format($$select public.voz_pode(%L)$$, :'F'))<>'');
reset role;
