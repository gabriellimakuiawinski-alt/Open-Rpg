-- Desfaz a etapa 38 (apaga silenciados e comandos). Só para emergência.
drop table if exists public.voz_comandos;
drop table if exists public.voz_mudos;
drop function if exists public.voz_mestre_travas();
