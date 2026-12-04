-- =====================================================================
-- OPEN RPG — ETAPA 28 (04/12/2026, Fase 4): sistema próprio da campanha
-- Re-executável. Para desfazer: schema_etapa28_sistema_proprio_desfazer.sql
-- Libera o valor 'proprio' em campanhas.sistema. A definição do sistema fica em campanhas.config.proprio
-- (a campanha já é gravada só pelo mestre). Limite: a definição não passa de 100 KB.
-- =====================================================================
alter table public.campanhas drop constraint if exists campanhas_sistema_ok;
alter table public.campanhas add constraint campanhas_sistema_ok check (sistema in ('op', 'sfl', 'modular', 'proprio'));
do $$ begin
  alter table public.campanhas add constraint campanhas_proprio_limite check (pg_column_size(config->'proprio') is null or pg_column_size(config->'proprio') <= 100000);
exception when duplicate_object then null; end $$;
