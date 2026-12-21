-- ATENÇÃO: elimina os rascunhos, modelos e publicações do Arquivo em todas as campanhas.
-- Exporte backups antes de executar. Não afeta fichas nem o quadro.
begin;
drop table if exists public.campanha_documentos_publicados;
drop table if exists public.campanha_documentos_rascunhos;
drop function if exists public.documentos_publicacao_trava();
drop function if exists public.documentos_rascunho_trava();
commit;
