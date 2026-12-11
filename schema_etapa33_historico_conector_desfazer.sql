-- Desfaz a etapa 33: volta a historico_anota da etapa 24 (sem a marca "pelo conector").
create or replace function public.historico_anota(m uuid, t text, so boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text;
begin
  if m is null or not exists (select 1 from public.mesas where id = m) then return; end if;
  if u is not null then select nome into n from public.profiles where id = u; end if;
  insert into public.mesa_historico(mesa_id, user_id, quem, texto, so_gerir)
    values (m, u, coalesce(left(n, 60), ''), left(t, 300), coalesce(so, false));
  delete from public.mesa_historico h where h.mesa_id = m and h.id <= (
    select id from public.mesa_historico where mesa_id = m order by id desc offset 500 limit 1);
end $$;
revoke all on function public.historico_anota(uuid, text, boolean) from public, anon, authenticated;
