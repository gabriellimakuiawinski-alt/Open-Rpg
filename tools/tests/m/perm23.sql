-- Etapa 43: o jogador também baixa os vídeos marcados "Baixar antes"; só o mestre marca.
\set M 'a2300000-0000-0000-0000-000000000001'
\set J 'a2300000-0000-0000-0000-000000000002'
\set X 'a2300000-0000-0000-0000-000000000003'
\set C 'b2300000-0000-0000-0000-000000000001'
\set T 'c2300000-0000-0000-0000-000000000001'
\set V 'd2300000-0000-0000-0000-000000000001'
\set W 'd2300000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated,anon;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m23@x','{"nome":"M"}'),(:'J','j23@x','{"nome":"J"}'),(:'X','x23@x','{"nome":"X"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp',:'M');
insert into public.mesas(id,nome,mestre_id,campanha_id) values (:'T','Mesa',:'M',:'C');
reset role;
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'C',:'J','jogador') on conflict do nothing;
insert into public.membros(mesa_id,user_id,papel) values (:'T',:'J','jogador') on conflict do nothing;
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.mesa_videos(id,mesa_id,nome,partes,tamanho) values (:'V',:'T','a',1,10),(:'W',:'T','b',1,10);
insert into storage.objects(bucket_id,name) values ('mesa-videos',:'T'||'/'||:'V'||'/0'),('mesa-videos',:'T'||'/'||:'W'||'/0');
update public.mesas set cutscene_antes=jsonb_build_array(jsonb_build_object('v',:'V','partes',1,'tam',10)) where id=:'T';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador baixa só o marcado',(select string_agg(name,',') from storage.objects where bucket_id='mesa-videos')=:'T'||'/'||:'V'||'/0');
select public.chk('jogador continua sem listar os vídeos',(select count(*) from public.mesa_videos)=0);
update public.mesas set cutscene_antes='[]'::jsonb where id=:'T';
select public.chk('jogador não marca',(select jsonb_array_length(cutscene_antes) from public.mesas where id=:'T')=1);
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('estranho não baixa o marcado',(select count(*) from storage.objects where bucket_id='mesa-videos')=0);
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('banco recusa mais de 5',public.erro(format($$update public.mesas set cutscene_antes='[1,2,3,4,5,6]'::jsonb where id=%L$$,:'T'))<>'');
select public.chk('banco recusa o que não é lista',public.erro(format($$update public.mesas set cutscene_antes='{}'::jsonb where id=%L$$,:'T'))<>'');
update public.mesas set cutscene_antes='[]'::jsonb where id=:'T';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('desmarcado fecha de novo',(select count(*) from storage.objects where bucket_id='mesa-videos')=0);
reset role;
