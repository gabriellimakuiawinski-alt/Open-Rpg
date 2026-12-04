-- Etapa 25: quadro de investigação v2 (privada, revelar para alguém, etiquetas, fios editáveis, descobertas).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm10.sql
\set M 'a1000000-0000-0000-0000-00000000000a'
\set A 'b1000000-0000-0000-0000-00000000000b'
\set J 'c1000000-0000-0000-0000-00000000000c'
\set K 'd1000000-0000-0000-0000-00000000000d'
\set F 'e1000000-0000-0000-0000-00000000000e'
\set C '91000000-0000-0000-0000-000000000010'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m10@x','{"nome":"Mestre Dez"}'),(:'A','a10@x','{"nome":"Admin"}'),(:'J','j10@x','{"nome":"Joana"}'),(:'K','k10@x','{"nome":"Kai"}'),(:'F','f10@x','{"nome":"De Fora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp10',:'M');
reset role;
select codigo as cod from public.campanhas where id=:'C' \gset
set role authenticated;
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
reset role;
update public.campanha_membros set papel='admin' where campanha_id=:'C' and user_id=:'A';

-- mestre põe um papel escondido e uma pista pública; jogadora põe uma nota privada e uma pública
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.quadro_itens(id,campanha_id,tipo,titulo,so_mestre,etiquetas,quando) values
  ('11111111-0000-4000-8000-000000000001',:'C','documento','Carta do padre',true,array[' Igreja ','igreja','','Tallinn'],'1999-03-02'),
  ('11111111-0000-4000-8000-000000000002',:'C','nota','Pista pública',false,'{}',null);
select set_config('request.jwt.claim.sub',:'J',false) \gset
insert into public.quadro_itens(id,campanha_id,tipo,titulo,privada,so_mestre) values ('11111111-0000-4000-8000-000000000003',:'C','nota','Minha suspeita',true,true);
insert into public.quadro_itens(id,campanha_id,tipo,titulo,visivel_para) values ('11111111-0000-4000-8000-000000000004',:'C','nota','Achei isso',array[:'K']::uuid[]);
reset role;

select public.chk('etiquetas limpas (sem espaço, sem vazia, sem repetida)', (select etiquetas from public.quadro_itens where id='11111111-0000-4000-8000-000000000001')=array['Igreja','Tallinn']);
select public.chk('data no jogo guardada', (select quando from public.quadro_itens where id='11111111-0000-4000-8000-000000000001')='1999-03-02');
select public.chk('privada nunca fica "só mestre"', (select not so_mestre from public.quadro_itens where id='11111111-0000-4000-8000-000000000003'));
select public.chk('jogador não escolhe para quem revelar', (select visivel_para='{}' from public.quadro_itens where id='11111111-0000-4000-8000-000000000004'));

set role authenticated;
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre não vê a nota privada da jogadora', not exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000003'));
update public.quadro_itens set titulo='mexi' where id='11111111-0000-4000-8000-000000000003';
select set_config('request.jwt.claim.sub',:'A',false) \gset
select public.chk('admin não vê a nota privada', not exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000003'));
select public.chk('admin vê o papel escondido', exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000001'));
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogadora vê a própria nota privada', exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000003'));
select public.chk('mestre não conseguiu editar a nota privada', (select titulo from public.quadro_itens where id='11111111-0000-4000-8000-000000000003')='Minha suspeita');
select public.chk('jogadora não vê o papel escondido', not exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000001'));
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador não vê a nota privada', not exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000003'));

-- mestre revela o papel escondido só para a Joana (e tenta incluir alguém de fora)
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.quadro_itens set visivel_para=array[:'J',:'F']::uuid[] where id='11111111-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('revelado: Joana vê o papel', exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000001'));
select public.chk('Joana vê a descoberta só dela', exists(select 1 from public.quadro_descobertas where item_id='11111111-0000-4000-8000-000000000001' and tipo='revelado_para'));
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('Kai continua sem ver o papel', not exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000001'));
select public.chk('Kai não vê a descoberta da Joana', not exists(select 1 from public.quadro_descobertas where item_id='11111111-0000-4000-8000-000000000001'));
reset role;
select public.chk('de fora da campanha não entra no visivel_para', (select visivel_para from public.quadro_itens where id='11111111-0000-4000-8000-000000000001')=array[:'J']::uuid[]);

-- jogadora tenta se revelar algo / tirar "só mestre" de papel do mestre
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
update public.quadro_itens set visivel_para=array[:'J',:'K']::uuid[] where id='11111111-0000-4000-8000-000000000001';
reset role;
select public.chk('jogadora não muda o visivel_para', (select visivel_para from public.quadro_itens where id='11111111-0000-4000-8000-000000000001')=array[:'J']::uuid[]);

-- mestre revela a todos
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.quadro_itens set so_mestre=false where id='11111111-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('revelado a todos: Kai vê', exists(select 1 from public.quadro_itens where id='11111111-0000-4000-8000-000000000001'));
select public.chk('descoberta pública anotada com o nome do mestre', exists(select 1 from public.quadro_descobertas where item_id='11111111-0000-4000-8000-000000000001' and tipo='revelado' and quem='Mestre Dez' and titulo='Carta do padre'));
select public.chk('papel novo público vira descoberta "novo"', exists(select 1 from public.quadro_descobertas where item_id='11111111-0000-4000-8000-000000000002' and tipo='novo'));
select public.chk('nota privada não vira descoberta', not exists(select 1 from public.quadro_descobertas where item_id='11111111-0000-4000-8000-000000000003'));
select public.chk('ninguém grava descoberta pela API', public.erro($$insert into public.quadro_descobertas(campanha_id,tipo,titulo) values ('91000000-0000-0000-0000-000000000010','novo','falsa')$$)<>'');
select public.chk('ninguém apaga descoberta pela API', public.erro($$delete from public.quadro_descobertas$$)<>'');

-- fios: estilo, cor e texto; travas
select set_config('request.jwt.claim.sub',:'J',false) \gset
insert into public.quadro_ligacoes(id,campanha_id,de,para) values ('22222222-0000-4000-8000-000000000001',:'C','11111111-0000-4000-8000-000000000002','11111111-0000-4000-8000-000000000004');
update public.quadro_ligacoes set estilo='tracejada',cor='azul',rotulo='mesma letra',para='11111111-0000-4000-8000-000000000001' where id='22222222-0000-4000-8000-000000000001';
select public.chk('autora edita o fio (estilo, cor, texto)', (select estilo='tracejada' and cor='azul' and rotulo='mesma letra' from public.quadro_ligacoes where id='22222222-0000-4000-8000-000000000001'));
select public.chk('ponta do fio não muda', (select para from public.quadro_ligacoes where id='22222222-0000-4000-8000-000000000001')='11111111-0000-4000-8000-000000000004');
select public.chk('estilo inválido recusado', public.erro($$update public.quadro_ligacoes set estilo='zigue' where id='22222222-0000-4000-8000-000000000001'$$)<>'');
select set_config('request.jwt.claim.sub',:'K',false) \gset
update public.quadro_ligacoes set rotulo='hackeado' where id='22222222-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('outro jogador não edita o fio', (select rotulo from public.quadro_ligacoes where id='22222222-0000-4000-8000-000000000001')='mesma letra');
update public.quadro_ligacoes set cor='preto' where id='22222222-0000-4000-8000-000000000001';
select public.chk('mestre edita o fio', (select cor from public.quadro_ligacoes where id='22222222-0000-4000-8000-000000000001')='preto');
select set_config('request.jwt.claim.sub',:'F',false) \gset
select public.chk('de fora não vê descobertas', not exists(select 1 from public.quadro_descobertas));
reset role;
select public.chk('papel antigo sem campos novos continua válido', public.erro($$insert into public.quadro_itens(campanha_id,tipo,titulo,autor) values ('91000000-0000-0000-0000-000000000010','nota','velha','a1000000-0000-0000-0000-00000000000a')$$)='');
select public.chk('etiquetas demais recusadas', public.erro($$insert into public.quadro_itens(campanha_id,tipo,autor,etiquetas) values ('91000000-0000-0000-0000-000000000010','nota','a1000000-0000-0000-0000-00000000000a',array['a','b','c','d','e','f','g','h','i','j','k','l','m'])$$)<>'');
select public.chk('anon não executa as funções novas', not has_function_privilege('anon','public.quadro_descoberta()','execute'));
