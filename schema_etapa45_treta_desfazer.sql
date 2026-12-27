-- Desfaz a etapa 45. Campanhas de Cai pra Treta! voltam para a ficha Modular (os dados da ficha continuam guardados).
drop trigger if exists treta_travas on public.personagens;
drop function if exists public.treta_travas();
update public.campanhas set sistema = 'modular' where sistema = 'treta';
alter table public.campanhas drop constraint if exists campanhas_sistema_ok;
alter table public.campanhas add constraint campanhas_sistema_ok check (sistema in ('op', 'sfl', 'modular', 'proprio'));
