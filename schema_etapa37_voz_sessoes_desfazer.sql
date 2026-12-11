-- Desfaz a etapa 37 (apaga as sessões e o uso do mês). Só para emergência.
drop function if exists public.voz_sair(text);
drop function if exists public.voz_ping(text, int, int, int);
drop function if exists public.voz_pode_puxar(text, text);
drop function if exists public.voz_dono(text);
drop function if exists public.voz_registrar(uuid, text);
drop function if exists public.voz_uso_mes();
drop table if exists public.voz_sessoes;
drop table if exists public.voz_uso;
