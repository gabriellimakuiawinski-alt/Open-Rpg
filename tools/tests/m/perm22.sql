-- Etapa 42 (cutscenes): só o mestre lista/envia/exibe; o jogador só baixa o vídeo que está sendo exibido.
\set M 'a2200000-0000-0000-0000-000000000001'
\set J 'a2200000-0000-0000-0000-000000000002'
\set X 'a2200000-0000-0000-0000-000000000003'
\set C 'b2200000-0000-0000-0000-000000000001'
\set T 'c2200000-0000-0000-0000-000000000001'
\set V 'd2200000-0000-0000-0000-000000000001'
\set W 'd2200000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m22@x','{"nome":"M"}'),(:'J','j22@x','{"nome":"J"}'),(:'X','x22@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp',:'M');
insert into public.mesas(id,nome,mestre_id,campanha_id) values (:'T','Mesa',:'M',:'C');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'J','jogador') on conflict do nothing;
insert into public.membros(mesa_id,user_id,papel) values (:'T',:'J','jogador') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.mesa_videos(id,mesa_id,nome,partes,tamanho) values (:'V',:'T','a',1,10),(:'W',:'T','b',1,10);
insert into storage.objects(bucket_id,name) values ('mesa-videos',:'T'||'/'||:'V'||'/0'),('mesa-videos',:'T'||'/'||:'W'||'/0');
select public.chk('mestre baixa os vídeos',(select count(*) from storage.objects where bucket_id='mesa-videos')=2);
select public.chk('relógio do servidor responde',public.agora_ms()>0);
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador não lista os vídeos',(select count(*) from public.mesa_videos)=0);
select public.chk('jogador não baixa antes de exibir',(select count(*) from storage.objects where bucket_id='mesa-videos')=0);
select public.chk('jogador não envia',public.erro(format($$insert into storage.objects(bucket_id,name) values ('mesa-videos',%L)$$,:'T'||'/'||:'V'||'/1'))<>'');
update public.mesas set cutscene=jsonb_build_object('v',:'V') where id=:'T';
select public.chk('jogador não exibe',(select cutscene from public.mesas where id=:'T')='{}'::jsonb);
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.mesas set cutscene=jsonb_build_object('v',:'V') where id=:'T';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('exibindo: jogador baixa só aquele vídeo',(select string_agg(name,',') from storage.objects where bucket_id='mesa-videos')=:'T'||'/'||:'V'||'/0');
delete from storage.objects where bucket_id='mesa-videos';
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('estranho não baixa',(select count(*) from storage.objects where bucket_id='mesa-videos')=0);
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('jogador não apagou nada',(select count(*) from storage.objects where bucket_id='mesa-videos')=2);
reset role; set role anon;
select public.chk('sem login não usa o relógio',public.erro('select public.agora_ms()')<>'');
reset role;
