-- Etapa 21: quem entra em cada canal privado de tempo real (políticas em realtime.messages).
-- Rodar num banco recém-criado: bash tools/tests/t/mkdb.sh && psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm7.sql
-- O Supabase confere o canal assim: define o tópico e testa se a conta lê (entrar/receber) e grava (enviar)
-- em realtime.messages. Aqui: realtime.topic() lê a configuração 'realtime.topic'.
\set M 'a7000000-0000-0000-0000-000000000001'
\set J 'c7000000-0000-0000-0000-000000000003'
\set K 'd7000000-0000-0000-0000-000000000004'
\set C '97000000-0000-0000-0000-000000000009'
\set C2 '97000000-0000-0000-0000-000000000010'
\set FJ '47000000-0000-0000-0000-000000000001'
\pset tuples_only on
\pset format unaligned
create or replace function public.chk(nome text, cond boolean) returns text language sql as $$ select case when coalesce(cond,false) then '  ok   ' else '  XX   ' end||nome $$;
create or replace function public.falha(sql text) returns boolean language plpgsql as $$ begin execute sql; return false; exception when others then return true; end $$;
-- lê: a conta enxerga alguma mensagem do tópico? (uma mensagem de cada tópico é criada pelo admin)
create or replace function public.rt_le(t text) returns boolean language plpgsql as $$
begin perform set_config('realtime.topic', t, true); return exists (select 1 from realtime.messages); end $$;
-- envia: a conta consegue gravar uma mensagem broadcast no tópico?
create or replace function public.rt_envia(t text, ext text default 'broadcast') returns boolean language plpgsql as $$
begin perform set_config('realtime.topic', t, true);
  insert into realtime.messages(topic, extension, event, payload) values (t, ext, 'dado', '{}'); return true;
exception when others then return false; end $$;
grant execute on function public.rt_le(text), public.rt_envia(text, text) to authenticated;

insert into auth.users(id,email,raw_user_meta_data) values (:'M','m7@x','{"nome":"Mestre"}'),(:'J','j7@x','{"nome":"Jog"}'),(:'K','k7@x','{"nome":"Fora"}');
set role authenticated; select set_config('request.jwt.claim.sub',:'M',false) \gset
insert into public.campanhas(id,nome,mestre_id) values (:'C','Camp7',:'M');
insert into public.mesas(nome,mestre_id,campanha_id) values ('Mesa7',:'M',:'C');
reset role;
select codigo as cod from public.campanhas where id=:'C' \gset
select id as mesa from public.mesas where campanha_id=:'C' \gset
-- outra campanha, do K, para conferir que um não entra no canal do outro
insert into public.campanhas(id,nome,mestre_id) values (:'C2','Camp do K',:'K');
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.entrar_na_campanha(:'cod') is not null as _ \gset
insert into public.personagens(id,user_id,campanha_id,nome,dados) values (:'FJ',:'J',:'C','Heroi','{}');
reset role;
-- uma mensagem de cada tópico (como o próprio Realtime faria)
insert into realtime.messages(topic,extension) values ('mesa:'||:'mesa','broadcast'),('quadro:'||:'C','broadcast'),('loja:'||:'C','broadcast'),('cidade:'||:'C','broadcast'),('ped-'||:'FJ','broadcast'),('inicio','broadcast'),('fichas','broadcast'),('quadro:'||:'C2','broadcast'),('outra-coisa','broadcast'),('mesa:nao-e-uuid','broadcast');

select public.chk('pré: J é membro da mesa', exists(select 1 from public.membros where mesa_id=:'mesa' and user_id=:'J'));
select public.chk('pré: M é membro da mesa', exists(select 1 from public.membros where mesa_id=:'mesa' and user_id=:'M'));
select public.chk('pré: K não é membro da mesa', not exists(select 1 from public.membros where mesa_id=:'mesa' and user_id=:'K'));

set role authenticated;
-- mestre
select set_config('request.jwt.claim.sub',:'M',false) \gset
select public.chk('mestre entra no canal da mesa', public.rt_le('mesa:'||:'mesa'));
select public.chk('mestre envia no canal da mesa', public.rt_envia('mesa:'||:'mesa'));
select public.chk('mestre usa presença na mesa', public.rt_envia('mesa:'||:'mesa','presence'));
select public.chk('mestre entra no quadro, loja e cidade da campanha', public.rt_le('quadro:'||:'C') and public.rt_le('loja:'||:'C') and public.rt_le('cidade:'||:'C'));
select public.chk('mestre entra no canal de pedidos da ficha do jogador', public.rt_le('ped-'||:'FJ'));
select public.chk('mestre NÃO envia no quadro (só recebe do banco)', not public.rt_envia('quadro:'||:'C'));
-- jogador da campanha
select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador entra no canal da mesa', public.rt_le('mesa:'||:'mesa'));
select public.chk('jogador envia rolagem na mesa', public.rt_envia('mesa:'||:'mesa'));
select public.chk('jogador entra no quadro, loja e cidade da campanha', public.rt_le('quadro:'||:'C') and public.rt_le('loja:'||:'C') and public.rt_le('cidade:'||:'C'));
select public.chk('jogador entra no canal da própria ficha', public.rt_le('ped-'||:'FJ'));
select public.chk('jogador entra em inicio e fichas', public.rt_le('inicio') and public.rt_le('fichas'));
select public.chk('jogador NÃO entra no quadro de outra campanha', not public.rt_le('quadro:'||:'C2'));
select public.chk('jogador NÃO envia em inicio', not public.rt_envia('inicio'));
select public.chk('jogador NÃO envia em canal de pedidos', not public.rt_envia('ped-'||:'FJ'));
select public.chk('tópico desconhecido: ninguém entra', not public.rt_le('outra-coisa'));
select public.chk('mesa com id inválido: não entra nem dá erro', not public.rt_le('mesa:nao-e-uuid'));
-- de fora (conta logada que não é da mesa nem da campanha)
select set_config('request.jwt.claim.sub',:'K',false) \gset
select public.chk('de fora NÃO entra no canal da mesa', not public.rt_le('mesa:'||:'mesa'));
select public.chk('de fora NÃO envia rolagem na mesa', not public.rt_envia('mesa:'||:'mesa'));
select public.chk('de fora NÃO entra no quadro/loja/cidade', not (public.rt_le('quadro:'||:'C') or public.rt_le('loja:'||:'C') or public.rt_le('cidade:'||:'C')));
select public.chk('de fora NÃO entra no canal de pedidos da ficha', not public.rt_le('ped-'||:'FJ'));
select public.chk('de fora entra em inicio (só recebe o que o RLS deixa)', public.rt_le('inicio'));
reset role;
-- jogador removido da campanha perde o canal da mesa
delete from public.campanha_membros where campanha_id=:'C' and user_id=:'J';
set role authenticated; select set_config('request.jwt.claim.sub',:'J',false) \gset
select public.chk('jogador removido NÃO entra mais no canal da mesa', not public.rt_le('mesa:'||:'mesa'));
select public.chk('jogador removido NÃO envia mais na mesa', not public.rt_envia('mesa:'||:'mesa'));
reset role;
-- sem login (anon) nada
set role anon; select set_config('request.jwt.claim.sub','',false) \gset
select public.chk('sem login NÃO lê nada', public.falha($$select public.rt_le('inicio')$$) or not public.rt_le('inicio'));
reset role;
