-- Posse exclusiva, isolamento de mesas/campanhas e compartilhamento explícito no quadro.
\set M 'a2100000-0000-0000-0000-000000000001'
\set J 'a2100000-0000-0000-0000-000000000002'
\set K 'a2100000-0000-0000-0000-000000000003'
\set X 'a2100000-0000-0000-0000-000000000004'
\set N 'a2100000-0000-0000-0000-000000000005'
\set C 'b2100000-0000-0000-0000-000000000001'
\set D 'b2100000-0000-0000-0000-000000000002'
\set T 'c2100000-0000-0000-0000-000000000001'
\set U 'c2100000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m21@x','{"nome":"M"}'),(:'J','j21@x','{"nome":"J"}'),(:'K','k21@x','{"nome":"K"}'),(:'X','x21@x','{"nome":"X"}'),(:'N','n21@x','{"nome":"N"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp A',:'M','sfl'),(:'D','Camp B',:'M','sfl');
insert into public.mesas(id,nome,mestre_id,campanha_id) values (:'T','Mesa A',:'M',:'C'),(:'U','Mesa B',:'M',:'D');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'J','jogador'),(:'C',:'K','jogador'),(:'C',:'N','jogador') on conflict do nothing;
insert into public.membros(mesa_id,user_id,papel) values (:'T',:'J','jogador'),(:'T',:'K','jogador') on conflict do nothing;
-- etapa 34 pode sincronizar automaticamente os membros: N é removido da mesa, não da campanha.
delete from public.membros where mesa_id=:'T' and user_id=:'N';
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanha_documentos_rascunhos(campanha_id,tipo,arquivo_id,dados) values (:'C','doc','d1','{"id":"d1","name":"Carta","folder":"Local secreto"}');
select public.documentos_mover_pasta(:'C','d1','Hospital / Recepção');
select public.chk('mestre organiza pasta', (select dados->>'folder' from public.campanha_documentos_rascunhos where arquivo_id='d1')='Hospital / Recepção');
insert into public.campanha_documentos_publicados(campanha_id,arquivo_id,titulo,imagem,audiencia,estado,mesa_id) values (:'C','d1','Carta','data:image/png;base64,AA==','todos','mesa',:'T');
select public.chk('mestre não publica em mesa de outra campanha',public.erro(format($$insert into public.campanha_documentos_publicados(campanha_id,arquivo_id,titulo,imagem,audiencia,estado,mesa_id) values (%L,'hack','X','data:image/png;base64,AA==','todos','mesa',%L)$$,:'C',:'U'))<>'');
select set_config('request.jwt.claim.sub',:'N',false) \gset
select public.chk('membro que não está na mesa não vê a pista',(select count(*) from public.campanha_documentos_publicados)=0);
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador na mesa vê a pista, não o rascunho',(select count(*) from public.campanha_documentos_publicados)=1 and (select count(*) from public.campanha_documentos_rascunhos)=0);
select public.chk('não pode fixar pista ainda não recolhida',public.erro(format('select public.documentos_fixar_quadro(%L,%L)',:'C','d1'))<>'');
select public.chk('não pode alterar imagem nem título',public.erro($$update public.campanha_documentos_publicados set titulo='hack' where arquivo_id='d1'$$)<>'');
select public.chk('não pode recolher para outro jogador',public.erro(format($$update public.campanha_documentos_publicados set estado='inventario',portador_id=%L where arquivo_id='d1'$$,:'K'))<>'');
select public.documentos_pegar(:'C',:'T','d1');
select public.chk('posse atribuída ao jogador',(select portador_id from public.campanha_documentos_publicados where arquivo_id='d1')=:'J'::uuid);
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('segundo jogador perde acesso após coleta',(select count(*) from public.campanha_documentos_publicados)=0);
select public.chk('não pode recolher duas vezes',public.erro(format('select public.documentos_pegar(%L,%L,%L)',:'C',:'T','d1'))<>'');
select public.chk('não pode passar documento alheio',public.erro(format('select public.documentos_passar(%L,%L,%L)',:'C','d1',:'J'))<>'');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('não pode passar para fora da campanha',public.erro(format('select public.documentos_passar(%L,%L,%L)',:'C','d1',:'X'))<>'');
select public.documentos_fixar_quadro(:'C','d1') as item \gset
select public.chk('fixar duas vezes não duplica',public.documentos_fixar_quadro(:'C','d1')=:'item'::uuid);
select public.chk('original ainda de J',(select portador_id from public.campanha_documentos_publicados)=:'J'::uuid);
select set_config('request.jwt.claim.sub',:'N',false) \gset
select public.chk('quadro público até para membro fora da mesa',(select count(*) from public.quadro_itens where documento_arquivo_id='d1' and imagem='data:image/png;base64,AA==')=1);
select public.chk('cópia no quadro não concede posse',(select count(*) from public.campanha_documentos_publicados)=0);
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('estranho não transfere pistas',public.erro(format('select public.documentos_passar(%L,%L,%L)',:'C','d1',:'K'))<>'');
select public.chk('estranho não lê quadro nem documentos',(select count(*) from public.quadro_itens)=0 and (select count(*) from public.campanha_documentos_publicados)=0);
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('alteração direta do portador é bloqueada',public.erro(format($$update public.campanha_documentos_publicados set portador_id=%L where arquivo_id='d1'$$,:'K'))<>'');
select public.documentos_passar(:'C','d1',:'K');
select public.chk('antigo dono perde acesso ao passar',(select count(*) from public.campanha_documentos_publicados)=0);
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('novo dono recebe a pista',(select portador_id from public.campanha_documentos_publicados)=:'K'::uuid);
select public.documentos_devolver(:'C','d1');
select public.chk('voltou para a mesa',(select estado from public.campanha_documentos_publicados)='mesa');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre vê rascunho e cópia no quadro',(select count(*) from public.campanha_documentos_rascunhos)=1 and (select count(*) from public.quadro_itens)=1);
delete from public.campanha_documentos_publicados where arquivo_id='d1';
select public.chk('retirar original não apaga cópia pública',(select count(*) from public.quadro_itens)=1);
reset role;
set role anon;
select public.chk('anônimo não pode acessar função interna',not has_schema_privilege('anon','openrpg_documentos_privado','USAGE') and not exists(select 1 from pg_proc p join pg_namespace n on p.pronamespace=n.oid where n.nspname='openrpg_documentos_privado' and has_function_privilege('anon',p.oid,'EXECUTE')));
select public.chk('anônimo não pode recolher',public.erro(format('select public.documentos_pegar(%L,%L,%L)',:'C',:'T','d1'))<>'');
reset role;
