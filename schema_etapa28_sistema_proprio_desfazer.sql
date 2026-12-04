-- Desfaz a etapa 28. Campanhas que usavam o sistema próprio voltam para a ficha Modular (a definição fica guardada em config).
update public.campanhas set sistema = 'modular' where sistema = 'proprio';
alter table public.campanhas drop constraint if exists campanhas_proprio_limite;
alter table public.campanhas drop constraint if exists campanhas_sistema_ok;
alter table public.campanhas add constraint campanhas_sistema_ok check (sistema in ('op', 'sfl', 'modular'));
