-- =====================================================================
-- OPEN RPG — ETAPA 46 (27/12/2026): o que é do Search For Light só existe em campanha Search For Light
-- Re-executável. Para desfazer: schema_etapa46_sfl_exclusivo_desfazer.sql
-- Regras RESTRITIVAS: somam às que já existem (não abrem nada). Mapa da cidade (4 tabelas) e ações do SFL
-- só podem ser lidos e gravados quando a campanha usa o sistema 'sfl'. Nada é apagado: se a campanha voltar
-- para o SFL, o mapa volta.
-- =====================================================================
create or replace function public.c_sfl(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.campanhas x where x.id = c and x.sistema = 'sfl');
$$;
revoke all on function public.c_sfl(uuid) from public, anon;
grant execute on function public.c_sfl(uuid) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['cidade_mapa', 'cidade_jogador', 'cidade_grupo', 'cidade_cenarios', 'sfl_acoes'] loop
    execute format('drop policy if exists so_sfl on public.%I', t);
    execute format('create policy so_sfl on public.%I as restrictive for all to authenticated using (public.c_sfl(campanha_id)) with check (public.c_sfl(campanha_id))', t);
  end loop;
end $$;
