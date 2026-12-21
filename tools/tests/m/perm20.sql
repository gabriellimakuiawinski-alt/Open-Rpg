-- Arquivo: only actual campaign master writes; drafts never visible to players/admin.
\set M 'a2000000-0000-0000-0000-000000000001'
\set A 'a2000000-0000-0000-0000-000000000002'
\set J 'a2000000-0000-0000-0000-000000000003'
\set K 'a2000000-0000-0000-0000-000000000004'
\set X 'a2000000-0000-0000-0000-000000000005'
\set C 'b2000000-0000-0000-0000-00000000000c'
\set D 'b2000000-0000-0000-0000-00000000000d'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m20@x','{"nome":"M"}'),(:'A','a20@x','{"nome":"A"}'),(:'J','j20@x','{"nome":"J"}'),(:'K','k20@x','{"nome":"K"}'),(:'X','x20@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp A',:'M','op'),(:'D','Camp B',:'M','op');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'A','admin'),(:'C',:'J','jogador'),(:'C',:'K','jogador') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanha_documentos_rascunhos(campanha_id,tipo,arquivo_id,dados) values (:'C','doc','d1','{"id":"d1","v":{"segredo":"oculto"}}'),(:'D','doc','d2','{"id":"d2","v":{"segredo":"outro"}}'),(:'C','template','custom_1','{"id":"custom_1"}');
select public.chk('mestre lê próprios rascunhos e modelos', (select count(*) from public.campanha_documentos_rascunhos)=3);
select public.chk('não se pode mover um rascunho',public.erro(format($$update public.campanha_documentos_rascunhos set campanha_id=%L where arquivo_id='d1'$$,:'D'))<>'');
insert into public.campanha_documentos_publicados(campanha_id,arquivo_id,titulo,imagem,audiencia,destinatarios) values
 (:'C','d1','Somente para J','data:image/png;base64,AA==','selecionados',array[:'J'::uuid]),
 (:'C','d3','Para todos','data:image/png;base64,AA==','todos','{}'),
 (:'D','d2','Outra campanha','data:image/png;base64,AA==','todos','{}');
select public.chk('mestre publica para escolhido e todos', (select count(*) from public.campanha_documentos_publicados)=3);
select public.chk('destino de outra campanha recusado',public.erro(format($$update public.campanha_documentos_publicados set destinatarios=array[%L::uuid] where arquivo_id='d1'$$,:'X'))<>'');
select public.chk('imagem não é URL remota',public.erro($$update public.campanha_documentos_publicados set imagem='https://example.com/a.png' where arquivo_id='d1'$$)<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador não lê rascunhos ou modelos', (select count(*) from public.campanha_documentos_rascunhos)=0);
select public.chk('jogador escolhido vê a sua imagem e a geral', (select count(*) from public.campanha_documentos_publicados)=2);
select public.chk('jogador não publica via API',public.erro(format($$insert into public.campanha_documentos_publicados(campanha_id,arquivo_id,titulo,imagem,audiencia) values (%L,'hack','X','data:image/png;base64,AA==','todos')$$,:'C'))<>'');
select public.chk('jogador não cria rascunho via API',public.erro(format($$insert into public.campanha_documentos_rascunhos(campanha_id,tipo,arquivo_id,dados) values (%L,'doc','hack','{"id":"hack"}')$$,:'C'))<>'');
update public.campanha_documentos_publicados set titulo='hack' where arquivo_id='d1';
delete from public.campanha_documentos_publicados where arquivo_id='d1';
select public.chk('jogador não altera nem apaga publicação',(select titulo from public.campanha_documentos_publicados where arquivo_id='d1')='Somente para J');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador vê só a geral',(select count(*) from public.campanha_documentos_publicados)=1);
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin não é mestre: sem rascunhos',(select count(*) from public.campanha_documentos_rascunhos)=0);
select public.chk('admin também só vê a geral',(select count(*) from public.campanha_documentos_publicados)=1);
select public.chk('admin não publica',public.erro(format($$insert into public.campanha_documentos_publicados(campanha_id,arquivo_id,titulo,imagem,audiencia) values (%L,'admin','X','data:image/png;base64,AA==','todos')$$,:'C'))<>'');
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('não membro não vê nada',(select count(*) from public.campanha_documentos_publicados)=0);
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.campanha_documentos_rascunhos set dados='{"id":"d1","v":{"segredo":"mudou"}}' where arquivo_id='d1';
select public.chk('alterar rascunho não altera publicação',(select titulo from public.campanha_documentos_publicados where arquivo_id='d1')='Somente para J');
delete from public.campanha_documentos_publicados where arquivo_id='d1';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador perde o acesso após retirada',(select count(*) from public.campanha_documentos_publicados)=1);
reset role;
set role anon;
select public.chk('anônimo não recebe acesso à tabela',public.erro('select * from public.campanha_documentos_publicados')<>'');
reset role;
