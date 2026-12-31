-- Desfaz a etapa 48 (só emergência). ATENÇÃO: APAGA todas as anotações do mestre feitas em tokens e locais.
drop table if exists public.mesa_anotacoes;
drop function if exists public.mesa_anotacoes_travas();
