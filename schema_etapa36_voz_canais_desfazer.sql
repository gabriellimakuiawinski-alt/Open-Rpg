-- Desfaz a etapa 36 (APAGA os canais de voz). Só para emergência.
drop trigger if exists voz_canal_geral on public.campanhas;
drop function if exists public.voz_canal_geral();
drop table if exists public.voz_canais cascade;
drop function if exists public.voz_canais_travas();
drop function if exists public.voz_pode(uuid);
drop policy if exists openrpg_voz_ler on realtime.messages;
drop policy if exists openrpg_voz_enviar on realtime.messages;
