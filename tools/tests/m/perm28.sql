-- Etapa 48: anotações do mestre (só o mestre da mesa lê e grava; nem o admin).
\set M 'a2800000-0000-0000-0000-000000000001'
\set A 'a2800000-0000-0000-0000-000000000002'
\set J 'a2800000-0000-0000-0000-000000000003'
\set S 'b2800000-0000-0000-0000-000000000001'
\set C1 'c2800000-0000-0000-0000-000000000001'
\set C2 'c2800000-0000-0000-0000-000000000002'
\set CX 'c2800000-0000-0000-0000-000000000009'
\set T1 'd2800000-0000-0000-0000-000000000001'
\set TX 'd2800000-0000-0000-0000-000000000009'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m28@x','{"nome":"M"}'),(:'A','a28@x','{"nome":"A"}'),(:'J','j28@x','{"nome":"J"}');
insert into public.campanhas(id,nome,mestre_id) values (:'S','C',:'M');
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'S',:'A','admin'),(:'S',:'J','jogador');
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa 28',:'M',:'S');
insert into public.mesas(nome,mestre_id) values ('Mesa do J',:'J');
select id as me from public.mesas where nome='Mesa 28' \gset
select id as mj from public.mesas where nome='Mesa do J' \gset
insert into public.cenas(id,mesa_id,nome) values (:'C1',:'me','Um'),(:'C2',:'me','Dois'),(:'CX',:'mj','Fora');
update public.mesas set cena_ativa=:'C1' where id=:'me';
insert into public.tokens(id,cena_id,nome,x,y,criado_por) values (:'T1',:'C1','Baú',0,0,:'M'),(:'TX',:'CX','Alheio',0,0,:'J');
set role authenticated;
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre anota token',public.erro(format('insert into public.mesa_anotacoes(mesa_id,token_id,titulo,texto) values (%L,%L,''Baú'',''Armadilha'')',:'me',:'T1'))='');
select public.chk('mestre anota local',public.erro(format('insert into public.mesa_anotacoes(mesa_id,cena_id,x,y,w,h,titulo) values (%L,%L,0,0,50,50,''Porta'')',:'me',:'C1'))='');
select public.chk('um token, uma anotação',public.erro(format('insert into public.mesa_anotacoes(mesa_id,token_id,titulo) values (%L,%L,''x'')',:'me',:'T1'))<>'');
select public.chk('sem alvo é recusada',public.erro(format('insert into public.mesa_anotacoes(mesa_id,titulo) values (%L,''x'')',:'me'))<>'');
select public.chk('dois alvos é recusada',public.erro(format('insert into public.mesa_anotacoes(mesa_id,token_id,cena_id,x,y,w,h) values (%L,%L,%L,0,0,1,1)',:'me',:'T1',:'C1'))<>'');
select public.chk('local sem posição é recusado',public.erro(format('insert into public.mesa_anotacoes(mesa_id,cena_id) values (%L,%L)',:'me',:'C1'))<>'');
select public.chk('token de outra mesa é recusado',public.erro(format('insert into public.mesa_anotacoes(mesa_id,token_id) values (%L,%L)',:'me',:'TX')) like '%não é desta mesa%');
select public.chk('cena de outra mesa é recusada',public.erro(format('insert into public.mesa_anotacoes(mesa_id,cena_id,x,y,w,h) values (%L,%L,0,0,1,1)',:'me',:'CX')) like '%não é desta mesa%');
select public.chk('mestre não grava na mesa dos outros',public.erro(format('insert into public.mesa_anotacoes(mesa_id,cena_id,x,y,w,h) values (%L,%L,0,0,1,1)',:'mj',:'CX'))<>'');
select public.chk('texto gigante é recusado',public.erro('update public.mesa_anotacoes set texto=repeat(''a'',40001)') like '%grande demais%');
select public.chk('mestre lê as duas',(select count(*)=2 from public.mesa_anotacoes));
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin não lê',(select count(*)=0 from public.mesa_anotacoes));
select public.chk('admin não cria',public.erro(format('insert into public.mesa_anotacoes(mesa_id,cena_id,x,y,w,h) values (%L,%L,0,0,1,1)',:'me',:'C1'))<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador não lê',(select count(*)=0 from public.mesa_anotacoes));
select public.chk('jogador não cria',public.erro(format('insert into public.mesa_anotacoes(mesa_id,token_id) values (%L,%L)',:'me',:'T1'))<>'');
update public.mesa_anotacoes set texto='invadi'; delete from public.mesa_anotacoes;
reset role;
select public.chk('jogador não muda nem apaga',(select count(*)=2 and bool_and(texto<>'invadi') from public.mesa_anotacoes));
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.tokens set cena_id=:'C2' where id=:'T1';
select public.chk('token muda de cena e a anotação vai junto',(select texto='Armadilha' from public.mesa_anotacoes where token_id=:'T1'));
delete from public.tokens where id=:'T1';
select public.chk('excluir o token não perde a anotação',(select count(*)=1 from public.mesa_anotacoes where token_id=:'T1'));
select public.chk('e dá para editar mesmo assim',public.erro(format('update public.mesa_anotacoes set texto=''b'' where token_id=%L',:'T1'))='');
delete from public.cenas where id=:'C1';
select public.chk('apagar a cena apaga a anotação do local',(select count(*)=1 from public.mesa_anotacoes));
reset role;
select public.chk('anon sem acesso',not has_table_privilege('anon','public.mesa_anotacoes','select') and not has_function_privilege('anon','public.mesa_anotacoes_travas()','execute'));
