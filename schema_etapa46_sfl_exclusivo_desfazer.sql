-- Desfaz a etapa 46 (o mapa da cidade e as ações do SFL voltam a valer em qualquer campanha).
do $$
declare t text;
begin
  foreach t in array array['cidade_mapa', 'cidade_jogador', 'cidade_grupo', 'cidade_cenarios', 'sfl_acoes'] loop
    execute format('drop policy if exists so_sfl on public.%I', t);
  end loop;
end $$;
drop function if exists public.c_sfl(uuid);
