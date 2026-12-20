-- Etapa 31: ações do Search For Light (ataque, resposta do alvo, cura, Infecção 10, pedido de teste).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm12.sql
\set M 'ac000000-0000-0000-0000-000000000001'
\set J 'cc000000-0000-0000-0000-000000000002'
\set K 'cc000000-0000-0000-0000-000000000003'
\set X 'cc000000-0000-0000-0000-000000000004'
\set C 'bc000000-0000-0000-0000-00000000000c'
\set FJ 'fc000000-0000-0000-0000-000000000001'
\set FK 'fc000000-0000-0000-0000-000000000002'
\set FN 'fc000000-0000-0000-0000-000000000003'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.erro(sql text) returns text language plpgsql as $$ begin execute sql; return ''; exception when others then return sqlerrm; end $$;
grant execute on function public.erro(text) to authenticated;
create or replace function public.pv(f uuid, s text default 'pv') returns numeric language sql security definer as $$ select (x->>'cur')::numeric from public.personagens p, jsonb_array_elements(p.dados->'stats') x where p.id=f and x->>'id'=s $$;
grant execute on function public.pv(uuid, text) to authenticated;
insert into auth.users(id,email,raw_user_meta_data) values (:'M','m12@x','{"nome":"Mestre"}'),(:'J','j12@x','{"nome":"Jogadora"}'),(:'K','k12@x','{"nome":"Kai"}'),(:'X','x12@x','{"nome":"Fora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id,sistema) values (:'C','Camp12',:'M','sfl');
reset role;
select codigo as cod from public.campanhas where id=:'C' \gset
set role authenticated;
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
insert into public.personagens(id,user_id,nome,campanha_id,dados) values (:'FJ',:'J','Ana',:'C',
  '{"stats":[{"id":"pv","cur":14,"max":14},{"id":"pe","cur":9,"max":9},{"id":"medo","cur":0,"max":5},{"id":"inf","cur":9,"max":10}],"inv":{"items":[{"id":"taco","n":"Taco","tipo":"arma","qtd":1},{"id":"bal","n":"Balas","tipo":"municao","qtd":20}]},"sfl":{}}');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
insert into public.personagens(id,user_id,nome,campanha_id,dados) values (:'FK',:'K','Kai',:'C',
  '{"stats":[{"id":"pv","cur":12,"max":12},{"id":"pe","cur":8,"max":8},{"id":"medo","cur":1,"max":5},{"id":"inf","cur":0,"max":10}],"inv":{"items":[]},"sfl":{}}');
select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.personagens(id,user_id,nome,campanha_id,npc,dados) values (:'FN',:'M','Viral',:'C',true,
  '{"stats":[{"id":"pv","cur":6,"max":6},{"id":"pe","cur":5,"max":5},{"id":"medo","cur":0,"max":5},{"id":"inf","cur":0,"max":10}],"inv":{"items":[]},"sfl":{"infectado":"viral"}}');

-- ataque da Ana no Kai
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogadora cria ataque com a própria ficha', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo,dados) values (%L,'ataque',%L,%L,'{"total":16}')$$, :'C',:'FJ',:'FK'))='');
select public.chk('não cria ataque com a ficha de outro', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo) values (%L,'ataque',%L,%L)$$, :'C',:'FK',:'FJ')) like '%row-level security%');
select public.chk('não cria ação já resolvida', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo,estado) values (%L,'ataque',%L,%L,'resolvida')$$, :'C',:'FJ',:'FK')) like '%row-level security%');
select public.chk('jogadora não pede teste (só o mestre)', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,alvo) values (%L,'teste',%L)$$, :'C',:'FK')) like '%row-level security%');
select public.chk('ninguém altera a ação direto', public.erro($$update public.sfl_acoes set estado='resolvida'$$) like '%permission denied%');
select id as at1 from public.sfl_acoes where atacante=:'FJ' and tipo='ataque' limit 1 \gset
select public.chk('quem atacou não responde pelo alvo', public.erro(format($$select public.sfl_responder(%L,'{}','[]')$$, :'at1')) like '%Sem permissão%');

select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('conta de fora não vê as ações', (select count(*) from public.sfl_acoes)=0);
select public.chk('conta de fora não responde', public.erro(format($$select public.sfl_responder(%L,'{}','[]')$$, :'at1')) like '%Sem permissão%');

select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('o alvo vê a ação', (select count(*) from public.sfl_acoes where id=:'at1')=1);
select public.chk('o alvo responde: −5 PV nele e arma de quem atacou quebrada (1 natural)', public.erro(format($$select public.sfl_responder(%L,'{"reacao":"esquiva","total":12}','[{"f":"b","st":"pv","d":-5},{"f":"b","st":"pe","d":-1},{"f":"a","item":"taco","quebrada":true}]')$$, :'at1'))='');
select public.chk('PV do Kai 12 → 7 e Fôlego 8 → 7', public.pv(:'FK')=7 and public.pv(:'FK','pe')=7);
select public.chk('arma da Ana quebrada', (select (x->>'quebrada')::boolean from public.personagens p, jsonb_array_elements(p.dados->'inv'->'items') x where p.id=:'FJ' and x->>'id'='taco'));
select public.chk('responder duas vezes não aplica de novo', public.erro(format($$select public.sfl_responder(%L,'{}','[{"f":"b","st":"pv","d":-5}]')$$, :'at1')) like '%já foi resolvida%' and public.pv(:'FK')=7);

-- o alvo não pode curar quem atacou nem mexer na munição dele
select set_config('request.jwt.claim.sub',:'J',false) \gset
insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo) values (:'C','ataque',:'FJ',:'FK');
select id as at2 from public.sfl_acoes where atacante=:'FJ' and estado='pendente' limit 1 \gset
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('alvo não aumenta a vida de quem atacou', public.erro(format($$select public.sfl_responder(%L,'{}','[{"f":"a","st":"pv","d":5}]')$$, :'at2')) like '%não permitido%');
select public.chk('alvo não mexe na munição de quem atacou', public.erro(format($$select public.sfl_responder(%L,'{}','[{"f":"a","item":"bal","qtd":-20}]')$$, :'at2')) like '%não permitido%');
select public.chk('contra-ataque: tira PV de quem atacou', public.erro(format($$select public.sfl_responder(%L,'{"reacao":"contra"}','[{"f":"a","st":"pv","d":-3}]')$$, :'at2'))='' and public.pv(:'FJ')=11);

-- PV nunca abaixo de 0 nem acima do máximo
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('ajustar a própria ficha: −100 PV para em 0', public.erro(format($$select public.sfl_ajustar(%L,'[{"st":"pv","d":-100}]')$$, :'FJ'))='' and public.pv(:'FJ')=0);
select public.chk('ajustar: +100 PV para no máximo', public.erro(format($$select public.sfl_ajustar(%L,'[{"st":"pv","d":100}]')$$, :'FJ'))='' and public.pv(:'FJ')=14);
select public.chk('ajustar: gasta 1 bala (sem erro)', public.erro(format($$select public.sfl_ajustar(%L,'[{"item":"bal","qtd":-1}]')$$, :'FJ'))='');
select public.chk('ajustar: sobram 19 balas', (select (x->>'qtd')::int from public.personagens p, jsonb_array_elements(p.dados->'inv'->'items') x where p.id=:'FJ' and x->>'id'='bal')=19);
select public.chk('não ajusta a ficha de outro jogador', public.erro(format($$select public.sfl_ajustar(%L,'[{"st":"pv","d":-1}]')$$, :'FK')) like '%Sem permissão%');
select public.chk('efeito inválido é recusado', public.erro(format($$select public.sfl_ajustar(%L,'[{"st":"dinheiro","d":100}]')$$, :'FJ')) like '%inválido%');
select public.chk('condição grande demais é recusada', public.erro(format($$select public.sfl_ajustar(%L,'[{"cond":%s}]')$$, :'FJ', (select jsonb_agg(jsonb_build_object('k','x')) from generate_series(1,21))::text)) like '%inválidas%');

-- jogadora não ataca com o NPC do mestre e não vê a ficha dele, mas pode atacá-lo
select public.chk('jogadora não vê a ficha do NPC', (select count(*) from public.personagens where id=:'FN')=0);
select public.chk('jogadora ataca o NPC', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo) values (%L,'ataque',%L,%L)$$, :'C',:'FJ',:'FN'))='');
select id as at3 from public.sfl_acoes where alvo=:'FN' limit 1 \gset
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador não responde pelo NPC', public.erro(format($$select public.sfl_responder(%L,'{}','[]')$$, :'at3')) like '%Sem permissão%');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre responde pelo NPC: −4 PV', public.erro(format($$select public.sfl_responder(%L,'{"reacao":"esquiva"}','[{"f":"b","st":"pv","d":-4}]')$$, :'at3'))='' and public.pv(:'FN')=2);

-- cura: quem cura aplica sozinho, só PV para cima, Medo e Infecção para baixo
select set_config('request.jwt.claim.sub',:'K',false) \gset
insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo,dados) values (:'C','cura',:'FK',:'FJ','{"item":"Bandagem"}');
select id as cu1 from public.sfl_acoes where tipo='cura' and autor=:'K' limit 1 \gset
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.sfl_ajustar(:'FJ','[{"st":"pv","d":-6}]') is not null as _ \gset
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('cura não tira PV do ferido', public.erro(format($$select public.sfl_responder(%L,'{}','[{"f":"b","st":"pv","d":-3}]')$$, :'cu1')) like '%não permitido%');
select public.chk('cura: +3 PV e ferimento tratado', public.erro(format($$select public.sfl_responder(%L,'{"cura":3}','[{"f":"b","st":"pv","d":3},{"f":"b","tratado":true}]')$$, :'cu1'))='' and public.pv(:'FJ')=11);

-- Infecção 10: janela de intervenção
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.sfl_ajustar(:'FJ','[{"st":"inf","d":1}]') is not null as _ \gset
select public.chk('Infecção chegou a 10', public.pv(:'FJ','inf')=10);
select public.chk('jogadora abre a janela da própria transformação', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,alvo) values (%L,'transformacao',%L)$$, :'C',:'FJ'))='');
select public.chk('não abre a janela na ficha de outro', public.erro(format($$insert into public.sfl_acoes(campanha_id,tipo,alvo) values (%L,'transformacao',%L)$$, :'C',:'FK')) like '%row-level security%');
select id as tr1 from public.sfl_acoes where tipo='transformacao' limit 1 \gset
select set_config('request.jwt.claim.sub',:'X',false) \gset
select public.chk('conta de fora não intervém', public.erro(format($$select public.sfl_intervir(%L,2,'x')$$, :'tr1')) like '%Sem permissão%');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('redução fora de 1 a 3 é recusada', public.erro(format($$select public.sfl_intervir(%L,5,'x')$$, :'tr1')) like '%entre 1 e 3%');
select public.chk('Kai segura a mão (−2)', public.erro(format($$select public.sfl_intervir(%L,2,'Segurar a mão')$$, :'tr1'))='');
select public.chk('a Infecção cai para 8 e a transformação é evitada', public.pv(:'FJ','inf')=8
  and (select estado='resolvida' and (resposta->>'evitada')::boolean from public.sfl_acoes where id=:'tr1'));
select public.chk('depois de resolvida não intervém mais', public.erro(format($$select public.sfl_intervir(%L,1,'x')$$, :'tr1')) like '%já aconteceu%');

-- pedido de teste com DT escondida
select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.sfl_acoes(campanha_id,tipo,alvo,dados) values (:'C','teste',:'FK','{"pericia":"Técnica"}');
select id as te1 from public.sfl_acoes where tipo='teste' limit 1 \gset
select public.chk('mestre guarda a DT escondida', public.erro(format($$insert into public.sfl_acoes_dt(acao_id,dt) values (%L,18)$$, :'te1'))='');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('jogador não lê a DT escondida', (select count(*) from public.sfl_acoes_dt)=0);
select public.chk('jogador não grava DT', public.erro(format($$insert into public.sfl_acoes_dt(acao_id,dt) values (%L,5)$$, :'te1')) like '%row-level security%' or public.erro(format($$insert into public.sfl_acoes_dt(acao_id,dt) values (%L,5)$$, :'te1')) like '%duplicate%');
select public.chk('pedido de teste não muda a ficha', public.erro(format($$select public.sfl_responder(%L,'{"total":17}','[{"f":"b","st":"pv","d":5}]')$$, :'te1')) like '%não muda a ficha%');
select public.chk('jogador responde o teste com a rolagem', public.erro(format($$select public.sfl_responder(%L,'{"total":17}','[]')$$, :'te1'))='');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre lê a DT e a resposta', (select dt from public.sfl_acoes_dt where acao_id=:'te1')=18 and (select (resposta->>'total')::int from public.sfl_acoes where id=:'te1')=17);

-- cancelar
select set_config('request.jwt.claim.sub',:'J',false) \gset
insert into public.sfl_acoes(campanha_id,tipo,atacante,alvo) values (:'C','ataque',:'FJ',:'FK');
select id as at4 from public.sfl_acoes where estado='pendente' and autor=:'J' order by criado desc limit 1 \gset
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador não cancela', public.erro(format($$select public.sfl_cancelar(%L)$$, :'at4')) like '%Não dá%');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('quem criou cancela', public.erro(format($$select public.sfl_cancelar(%L)$$, :'at4'))='');
select public.chk('ação fica cancelada', (select estado from public.sfl_acoes where id=:'at4')='cancelada');
reset role;
select public.chk('sem login: nada de função', public.erro($$set role anon; select public.sfl_ajustar(null,'[]')$$) like '%permission denied%');
reset role;

-- Persuasão em grupo da transformação
set role authenticated;
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.sfl_ajustar(:'FJ','[{"st":"inf","d":2}]') is not null as _ \gset
insert into public.sfl_acoes(campanha_id,tipo,alvo) values (:'C','transformacao',:'FJ');
select id as tr2 from public.sfl_acoes where tipo='transformacao' and estado='pendente' limit 1 \gset
select public.chk('quem se transforma não rola a Persuasão do grupo', public.erro(format($$select public.sfl_grupo(%L,15)$$, :'tr2')) like '%Vontade%');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('aliado registra a Persuasão', public.erro(format($$select public.sfl_grupo(%L,16)$$, :'tr2'))='');
select public.chk('aliado não rola duas vezes', public.erro(format($$select public.sfl_grupo(%L,20)$$, :'tr2')) like '%já rolou%');
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('Vontade passou: volta com 9', public.erro(format($$select public.sfl_responder(%L,'{"vontade":17,"passou":true}','[{"f":"b","st":"inf","d":-1}]')$$, :'tr2'))='');
select public.chk('Infecção 9 depois de resistir', public.pv(:'FJ','inf')=9);

-- segredo e última lembrança
select public.chk('dona grava o segredo', public.erro(format($$insert into public.sfl_privado(personagem_id,segredo,lembranca) values (%L,'roubou o laboratório','o caminhão branco')$$, :'FJ'))='');
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('outro jogador não lê o segredo', (select count(*) from public.sfl_privado)=0);
select public.chk('outro jogador não grava no segredo dela', public.erro(format($$insert into public.sfl_privado(personagem_id,segredo) values (%L,'x')$$, :'FJ')) like '%row-level%' or public.erro(format($$insert into public.sfl_privado(personagem_id,segredo) values (%L,'x')$$, :'FJ')) like '%duplicate%');
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre lê o segredo', (select segredo from public.sfl_privado where personagem_id=:'FJ')='roubou o laboratório');

-- travas do mestre: marco, marcos de infectado e aprovação da habilidade própria
select set_config('request.jwt.claim.sub',:'J',false) \gset
update public.personagens set dados = jsonb_set(jsonb_set(jsonb_set(dados,'{sfl,marco}','8'),'{sfl,marcosInf}','4'),'{sfl,hpOk}','"x"') where id=:'FJ';
select public.chk('jogadora não sobe o próprio marco', (select dados->'sfl'->'marco' is null and dados->'sfl'->'marcosInf' is null and dados->'sfl'->'hpOk' is null from public.personagens where id=:'FJ'));
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.personagens set dados = jsonb_set(jsonb_set(dados,'{sfl,marco}','4'),'{sfl,hpOk}','"aprovada"') where id=:'FJ';
select public.chk('mestre concede o marco 4 e aprova', (select (dados->'sfl'->>'marco')::int=4 and dados->'sfl'->>'hpOk'='aprovada' from public.personagens where id=:'FJ'));
select set_config('request.jwt.claim.sub',:'J',false) \gset
update public.personagens set dados = jsonb_set(jsonb_set(dados,'{sfl,marco}','0'),'{sfl,nota}','"ok"') where id=:'FJ';
select public.chk('jogadora não volta o marco, mas grava o resto', (select (dados->'sfl'->>'marco')::int=4 and dados->'sfl'->>'nota'='ok' from public.personagens where id=:'FJ'));
select public.chk('ajustes pela função não mexem no marco', public.erro(format($$select public.sfl_ajustar(%L,'[{"st":"pv","d":-1}]')$$, :'FJ'))='' and (select (dados->'sfl'->>'marco')::int from public.personagens where id=:'FJ')=4);
insert into public.personagens(user_id,nome,campanha_id,dados) values (:'J','Nova',:'C','{"sfl":{"marco":8,"hpOk":"x"}}');
select public.chk('ficha nova na campanha nasce sem marco', (select dados->'sfl'->'marco' is null and dados->'sfl'->'hpOk' is null from public.personagens where nome='Nova'));
reset role;

-- Etapa 39: a repetição da marca aborta toda a alteração na transação.
set role authenticated;
select set_config('request.jwt.claim.sub',:'M',false) \gset
update public.campanhas set config=jsonb_set(coalesce(config,'{}'::jsonb),'{sfl}','{"rep":{"Aliados":3,"Inimigos":-3}}') where id=:'C';
select public.chk('preço com reputação +3', public.sfl_preco_loja(100,:'C','Aliados')=80);
select public.chk('preço com reputação -3', public.sfl_preco_loja(100,:'C','Inimigos')=140);
select public.chk('preço sem facção', public.sfl_preco_loja(100,:'C',null)=100);
select public.chk('marca de ação aceita',public.erro(format($$select public.sfl_ajustar(%L,'[{"uso":"turno-acao","v":{"c":1,"s":1,"d":1,"r":1}}]')$$, :'FJ'))='');
select public.chk('marca duplicada rejeitada',public.erro(format($$select public.sfl_ajustar(%L,'[{"uso":"turno-acao","v":{"c":1,"s":1,"d":1,"r":1}}]')$$, :'FJ')) like '%já foi usada%');
select public.chk('rodada seguinte permitida',public.erro(format($$select public.sfl_ajustar(%L,'[{"uso":"turno-acao","v":{"c":1,"s":1,"d":1,"r":2}}]')$$, :'FJ'))='');
select public.chk('suprimento do dia aceito',public.erro(format($$select public.sfl_ajustar(%L,'[{"uso":"sobrevivencia-dia","v":{"d":1,"comida":0,"agua":0}}]')$$, :'FJ'))='');
select public.chk('suprimento repetido rejeitado',public.erro(format($$select public.sfl_ajustar(%L,'[{"uso":"sobrevivencia-dia","v":{"d":1,"comida":0,"agua":0}}]')$$, :'FJ')) like '%já processados%');
reset role;
