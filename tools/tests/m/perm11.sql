-- Etapa 30: névoa no servidor (mapa em pedaços). O jogador só baixa os pedaços abertos; o mapa inteiro fica com o mestre.
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm11.sql
\set M 'ab000000-0000-0000-0000-000000000001'
\set J 'cb000000-0000-0000-0000-000000000003'
\set C 'bb000000-0000-0000-0000-00000000000b'
\set A1 'a1b00000-0000-0000-0000-000000000001'
\set A2 'a1b00000-0000-0000-0000-000000000002'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
-- objeto visível a quem está logado agora (como o Storage faz ao assinar o link)
create or replace function public.ve(n text) returns boolean language sql as $$ select exists(select 1 from storage.objects where bucket_id='mesa-arquivos' and name=n) $$;
grant execute on function public.ve(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m11@x','{"nome":"Mestre"}'),(:'J','j11@x','{"nome":"Jogadora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp11',:'M');
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa11',:'M',:'C');
reset role;
select id as mesa from public.mesas where campanha_id=:'C' \gset
select codigo as cod from public.campanhas where id=:'C' \gset
\set P1 :mesa/:A1.webp
\set P2 :mesa/:A2.webp
\set T0 :mesa/:A1/0
\set T1 :mesa/:A1/1
\set T2 :mesa/:A1/2
\set U0 :mesa/:A2/0
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.cenas(mesa_id,nome) values (:'mesa','Porão'),(:'mesa','Igreja');
reset role;
select id as cporao from public.cenas where nome='Porão' and mesa_id=:'mesa' \gset
select id as cigreja from public.cenas where nome='Igreja' and mesa_id=:'mesa' \gset
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.ativar_cena(:'cporao') is null as _ \gset
insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,criado_por) values (:'A1',:'mesa','mapa','Porão',:'P1','image/webp',:'M'),(:'A2',:'mesa','mapa','Igreja',:'P2','image/webp',:'M');
insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos',:'P1',:'M'),('mesa-arquivos',:'P2',:'M');
insert into public.mapas_cena(cena_id,arquivo_id,x,y,escala) values (:'cporao',:'A1',0,0,1),(:'cigreja',:'A2',0,0,1);
select public.chk('mestre envia pedaços do mapa', public.erro(format($$insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos',%L,%L),('mesa-arquivos',%L,%L),('mesa-arquivos',%L,%L),('mesa-arquivos',%L,%L)$$, :'T0',:'M',:'T1',:'M',:'T2',:'M',:'U0',:'M'))='');
select public.chk('pedaço com nome estranho é recusado', public.erro(format($$insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos',%L,%L)$$, :'mesa'||'/'||:'A1'||'/x.png',:'M')) like '%row-level security%');
select public.chk('pedaço de mapa de outra mesa é recusado', public.erro(format($$insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos',%L,%L)$$, :'C'||'/'||:'A1'||'/3',:'M')) like '%row-level security%');

select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('antes de cortar: jogadora baixa o mapa inteiro da cena visível', public.ve(:'P1'));
select public.chk('antes de cortar: pedaços ainda não valem', not public.ve(:'T0'));
select public.chk('mapa de cena escondida: nada', not public.ve(:'P2') and not public.ve(:'U0'));

select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.arquivos set ladrilho=512, largura=1500, altura=500 where id in (:'A1',:'A2');
-- bits: pedaço 0 e 2 abertos (0b101 = 5 = 'BQ==')
update public.mapas_cena set abertos='BQ==' where arquivo_id=:'A1';
select public.chk('mestre ainda vê o mapa inteiro e todos os pedaços', public.ve(:'P1') and public.ve(:'T0') and public.ve(:'T1') and public.ve(:'T2'));

select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('depois de cortar: jogadora NÃO baixa o mapa inteiro', not public.ve(:'P1'));
select public.chk('jogadora ainda lê a linha do arquivo (tamanho e pedaço)', (select ladrilho=512 and largura=1500 from public.arquivos where id=:'A1'));
select public.chk('pedaço aberto: baixa', public.ve(:'T0') and public.ve(:'T2'));
select public.chk('pedaço sob a névoa: não baixa', not public.ve(:'T1'));
select public.chk('pedaço além da lista: não baixa', not public.ladrilho_pode(:'mesa'||'/'||:'A1'||'/40','ler'));
select public.chk('mapa de cena escondida continua fechado', not public.ve(:'P2') and not public.ve(:'U0'));
select public.chk('jogadora não envia pedaço', public.erro(format($$insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos',%L,%L)$$, :'mesa'||'/'||:'A1'||'/5',:'J')) like '%row-level security%');
delete from storage.objects where name=:'T0';
update public.mapas_cena set abertos=null where arquivo_id=:'A1';
update public.arquivos set ladrilho=null where id=:'A1';
reset role;
select public.chk('jogadora não apaga pedaço', exists(select 1 from storage.objects where name=:'T0'));
select public.chk('jogadora não abre a névoa sozinha', (select abertos from public.mapas_cena where arquivo_id=:'A1')='BQ==');
select public.chk('jogadora não tira o corte do mapa', (select ladrilho from public.arquivos where id=:'A1')=512);
set role authenticated;

select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.mapas_cena set abertos=null where arquivo_id=:'A1';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('cena sem névoa (lista vazia): todos os pedaços, mas não o inteiro', public.ve(:'T1') and not public.ve(:'P1'));

select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.tokens(cena_id,nome,x,y,imagem_id,criado_por) values (:'cporao','Mapa de token',0,0,:'A1',:'M');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('mesma imagem usada num token visível: inteira liberada', public.ve(:'P1'));
select set_config('request.jwt.claim.sub',:'M',false) \gset
delete from public.tokens where nome='Mapa de token';
select public.chk('lista inválida é recusada pelo banco', public.erro(format($$update public.mapas_cena set abertos='nao é base64!' where arquivo_id=%L$$, :'A1')) like '%mapas_cena_abertos_ok%');
select public.chk('pedaço gigante é recusado (ladrilho fora do limite)', public.erro(format($$update public.arquivos set ladrilho=10 where id=%L$$, :'A1')) like '%arquivos_ladrilho_ok%');
select public.chk('mestre apaga pedaços', public.erro(format($$delete from storage.objects where name=%L$$, :'T2'))='' and not public.ve(:'T2'));
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogadora não grava pedaço nem pela função', not public.ladrilho_pode(:'T0','gravar'));
select set_config('request.jwt.claim.sub','',false) \gset
select public.chk('sem login não lê pedaço', not public.ladrilho_pode(:'T0','ler'));
reset role;
