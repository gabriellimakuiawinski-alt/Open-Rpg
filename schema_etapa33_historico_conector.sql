-- Etapa 33: o histórico da mesa passa a marcar o que foi feito pelo conector do Claude.
-- Muda só a função historico_anota: quando o login vem do conector (o token OAuth tem "client_id"),
-- o nome de quem fez ganha " (pelo conector)". Re-executável. Desfazer: schema_etapa33_historico_conector_desfazer.sql
create or replace function public.historico_anota(m uuid, t text, so boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text; c text;
begin
  -- mesa sendo apagada (ou cena apagada levando os tokens junto): não anota
  if m is null or not exists (select 1 from public.mesas where id = m) then return; end if;
  if u is not null then select nome into n from public.profiles where id = u; end if;
  begin
    c := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'client_id';
  exception when others then c := null;
  end;
  n := left(coalesce(n, ''), 40) || case when coalesce(c, '') <> '' then ' (pelo conector)' else '' end;
  insert into public.mesa_historico(mesa_id, user_id, quem, texto, so_gerir)
    values (m, u, left(n, 60), left(t, 300), coalesce(so, false));
  delete from public.mesa_historico h where h.mesa_id = m and h.id <= (
    select id from public.mesa_historico where mesa_id = m order by id desc offset 500 limit 1);
end $$;
revoke all on function public.historico_anota(uuid, text, boolean) from public, anon, authenticated;
