-- Desfaz a etapa 31 (ações do Search For Light). Só para emergência: apaga o histórico de ações.
do $$ begin alter publication supabase_realtime drop table public.sfl_acoes;
exception when undefined_object then null; when undefined_table then null; end $$;
drop trigger if exists sfl_travas on public.personagens;
drop function if exists public.sfl_travas();
drop table if exists public.sfl_privado;
drop function if exists public.sfl_ve_privado(uuid);
drop function if exists public.sfl_grupo(uuid, int);
drop function if exists public.sfl_cancelar(uuid);
drop function if exists public.sfl_intervir(uuid, int, text);
drop function if exists public.sfl_responder(uuid, jsonb, jsonb);
drop function if exists public.sfl_ajustar(uuid, jsonb);
drop function if exists public.sfl_efeito(jsonb, jsonb);
drop table if exists public.sfl_acoes_dt;
drop table if exists public.sfl_acoes;
drop function if exists public.sfl_acoes_poda();
drop function if exists public.sfl_pode_editar(uuid);
drop function if exists public.sfl_da_campanha(uuid, uuid);
