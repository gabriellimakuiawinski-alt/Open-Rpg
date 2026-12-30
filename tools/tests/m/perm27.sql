-- Etapa 47: andares (quem vê qual andar, quem muda de andar).
\set M 'ad000000-0000-0000-0000-000000000001'
\set J 'cd000000-0000-0000-0000-000000000002'
\set K 'cd000000-0000-0000-0000-000000000003'
\set X 'cd000000-0000-0000-0000-000000000004'
\set S 'bd000000-0000-0000-0000-000000000001'
\set T0 'ce000000-0000-0000-0000-000000000000'
\set T1 'ce000000-0000-0000-0000-000000000001'
\set T2 'ce000000-0000-0000-0000-000000000002'
\set FO 'ce000000-0000-0000-0000-000000000009'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m27@x','{"nome":"M"}'),(:'J','j27@x','{"nome":"J"}'),(:'K','k27@x','{"nome":"K"}'),(:'X','x27@x','{"nome":"X"}');
insert into public.campanhas(id,nome,mestre_id) values (:'S','C',:'M');
insert into public.campanha_membros(campanha_id,user_id,papel) values (:'S',:'J','jogador'),(:'S',:'K','jogador');
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa 27',:'M',:'S');
select id as me from public.mesas where nome='Mesa 27' \gset
insert into public.cenas(id,mesa_id,nome,andar) values
 (:'T0',:'me','Térreo',jsonb_build_object('g','base','n',0,'lig',jsonb_build_array(jsonb_build_object('t','sobe','para',:'T1','x',100,'y',100,'w',100,'h',100,'px',500,'py',600)))),
 (:'T1',:'me','1º','{"g":"base","n":1,"lig":[]}'),(:'T2',:'me','2º','{"g":"base","n":2,"lig":[]}'),(:'FO',:'me','Fora',null);
update public.mesas set cena_ativa=:'T0' where id=:'me';
insert into public.personagens(id,user_id,campanha_id,nome,dados) values ('fd000000-0000-0000-0000-000000000001',:'J',:'S','PJ','{}'),('fd000000-0000-0000-0000-000000000002',:'K',:'S','PK','{}');
insert into public.tokens(id,cena_id,nome,x,y,criado_por,personagem_id,oculto) values
 ('dd000000-0000-0000-0000-000000000001',:'T0','PJ',900,900,:'M','fd000000-0000-0000-0000-000000000001',false),
 ('dd000000-0000-0000-0000-000000000002',:'T2','PK',10,10,:'M','fd000000-0000-0000-0000-000000000002',false),
 ('dd000000-0000-0000-0000-000000000003',:'T2','Emboscada',10,10,:'M',null,true);
create or replace function public.vejo() returns text language sql as $$ select coalesce(string_agg(nome, ',' order by nome),'') from public.cenas $$;
grant execute on function public.vejo() to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('modo junto: jogador só vê a cena ativa', public.vejo()='Térreo');
select public.chk('modo junto: jogador não muda de andar', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000002',:'T1')) <> '');
select public.chk('jogador não muda o modo', public.erro('update public.mesas set andares_modo=''cada''')='' and (select andares_modo='junto' from public.mesas where id=:'me'));
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.mesas set andares_modo='cada' where id=:'me';
select public.chk('mestre muda o modo e vê tudo', (select andares_modo='cada' from public.mesas where id=:'me') and public.vejo()='1º,2º,Fora,Térreo');
select public.chk('modo inválido recusado', public.erro('update public.mesas set andares_modo=''x''') <> '');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('modo cada: vê só o andar do próprio personagem', public.vejo()='2º');
select public.chk('não recebe token escondido nem de outro andar', (select string_agg(nome,',') from public.tokens)='PK');
select public.chk('move o próprio token fora da cena ativa', public.erro('select public.mover_token(''dd000000-0000-0000-0000-000000000002'',50,60)')='');
select public.chk('e a posição fica gravada', (select x=50 from public.tokens where nome='PK'));
select public.chk('não move token de outro andar', public.erro('select public.mover_token(''dd000000-0000-0000-0000-000000000001'',1,1)') <> '');
select public.chk('sem escada não muda de andar', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000002',:'T1')) like '%escada%');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('J vê o térreo', public.vejo()='Térreo');
select public.chk('longe da escada não sobe', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',:'T1')) like '%escada%');
select public.chk('não troca de cena direto na tabela', public.erro(format('update public.tokens set cena_id=%L where id=%L',:'T1','dd000000-0000-0000-0000-000000000001')) <> '');
select public.mover_token('dd000000-0000-0000-0000-000000000001',120,120) \gset
select public.chk('a escada só leva para onde ela leva', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',:'T2')) like '%escada%');
select public.chk('J não sobe o token de K', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000002',:'T1')) <> '');
select public.chk('na escada sobe', public.erro(format('select public.mudar_andar(%L,%L,1,1)','dd000000-0000-0000-0000-000000000001',:'T1'))='');
select public.chk('agora vê só o 1º andar', public.vejo()='1º');
select public.chk('chega no fim da escada, não onde pediu', (select x=475 and y=575 from public.tokens where nome='PJ'));
select public.chk('depois disso continua sem trocar de cena na tabela', public.erro(format('update public.tokens set cena_id=%L where nome=''PJ''',:'T0')) <> '');
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('de fora não vê nada nem muda', public.vejo()='' and public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',:'T0')) <> '');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre leva para qualquer andar e ponto', public.erro(format('select public.mudar_andar(%L,%L,7,8)','dd000000-0000-0000-0000-000000000001',:'T2'))='');
select public.chk('no lugar pedido', (select x=7 and y=8 and cena_id=:'T2' from public.tokens where nome='PJ'));
select public.chk('mestre leva para fora e traz de volta', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',:'FO'))='' and public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',:'T2'))='');
insert into public.mesas(nome,mestre_id) values ('Outra 27',:'M');
insert into public.cenas(mesa_id,nome) select id,'Outra' from public.mesas where nome='Outra 27';
select public.chk('mas não para outra mesa', public.erro(format('select public.mudar_andar(%L,%L)','dd000000-0000-0000-0000-000000000001',(select id from public.cenas where nome='Outra'))) <> '');
update public.mesas set cena_ativa=:'FO' where id=:'me';
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('cena ativa fora do lugar: todos veem a ativa', public.vejo()='Fora');
reset role;
select public.chk('anon não chama mudar_andar', not has_function_privilege('anon','public.mudar_andar(uuid,uuid,numeric,numeric)','execute') and not has_function_privilege('anon','public.cenas_de_jogador()','execute'));
select public.chk('andar gigante recusado', public.erro('update public.cenas set andar=jsonb_build_object(''g'',repeat(md5(random()::text),1000))') <> '');
