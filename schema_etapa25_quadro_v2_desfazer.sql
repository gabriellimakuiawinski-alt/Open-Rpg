-- Desfaz a etapa 25 (quadro de investigação v2). Volta o quadro ao jeito da etapa 7.
-- ATENÇÃO: apaga etiquetas, datas no jogo, notas privadas (viram papéis normais escondidos dos jogadores),
-- quem via o quê pelo "revelar para", estilo/cor/texto dos fios e o histórico de descobertas.
drop trigger if exists quadro_descoberta on public.quadro_itens;
drop function if exists public.quadro_descoberta();
drop table if exists public.quadro_descobertas;
drop trigger if exists quadro_ligacoes_travas on public.quadro_ligacoes;
drop function if exists public.quadro_ligacoes_travas();
drop policy if exists quadro_lig_editar on public.quadro_ligacoes;
alter table public.quadro_ligacoes drop constraint if exists quadro_ligacoes_v2;
alter table public.quadro_ligacoes drop column if exists estilo, drop column if exists cor, drop column if exists rotulo;
-- nota privada não pode virar pública ao desfazer: fica escondida dos jogadores (o mestre passa a ver)
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='quadro_itens' and column_name='privada') then
    execute 'update public.quadro_itens set so_mestre = true where privada';
  end if;
end $$;
alter table public.quadro_itens drop constraint if exists quadro_itens_v2_limites;
create or replace function public.quadro_itens_travas() returns trigger
language plpgsql set search_path = public as $$
begin
  new.autor := old.autor; new.campanha_id := old.campanha_id;
  return new;
end $$;
drop trigger if exists quadro_itens_travas on public.quadro_itens;
create trigger quadro_itens_travas before update on public.quadro_itens
  for each row execute function public.quadro_itens_travas();
drop policy if exists quadro_itens_ver on public.quadro_itens;
create policy quadro_itens_ver on public.quadro_itens for select to authenticated
  using (public.c_membro(campanha_id) and (not so_mestre or autor = (select auth.uid()) or public.c_gerir(campanha_id)));
drop policy if exists quadro_itens_editar on public.quadro_itens;
create policy quadro_itens_editar on public.quadro_itens for update to authenticated
  using (public.c_membro(campanha_id) and (autor = (select auth.uid()) or public.c_gerir(campanha_id)))
  with check (public.c_membro(campanha_id) and (not so_mestre or public.c_gerir(campanha_id)));
drop policy if exists quadro_itens_apagar on public.quadro_itens;
create policy quadro_itens_apagar on public.quadro_itens for delete to authenticated
  using (public.c_membro(campanha_id) and (autor = (select auth.uid()) or public.c_gerir(campanha_id)));
alter table public.quadro_itens drop column if exists etiquetas, drop column if exists quando, drop column if exists privada, drop column if exists visivel_para;
revoke execute on function public.quadro_itens_travas() from public, anon, authenticated;
