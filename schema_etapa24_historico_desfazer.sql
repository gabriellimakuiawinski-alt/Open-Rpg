-- Desfaz a etapa 24 (histórico da mesa). Apaga o histórico guardado; não mexe em mais nada.
drop trigger if exists historico on public.mesas;
drop trigger if exists historico on public.cenas;
drop trigger if exists historico on public.tokens;
drop trigger if exists historico on public.membros;
drop trigger if exists historico on public.arquivos;
drop function if exists public.historico_gatilho();
drop function if exists public.historico_anota(uuid, text, boolean);
drop table if exists public.mesa_historico;
