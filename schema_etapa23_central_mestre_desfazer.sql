-- Desfaz a etapa 23 (Central do mestre). ATENÇÃO: apaga o diário, as missões, os NPCs, as anotações e o
-- calendário guardados na Central. Exporte antes (botão "Exportar" na Central) se quiser guardar.
drop table if exists public.mestre_entradas;
drop function if exists public.mestre_entradas_atualizado();
