-- =====================================================================
-- OPEN RPG — ETAPA 30 (04/12/2026, Fase 4): névoa no servidor (mapa em pedaços)
-- Depende da etapa 27. Re-executável. Para desfazer: schema_etapa30_nevoa_servidor_desfazer.sql
-- O aparelho do mestre corta cada mapa da cena em pedaços quadrados ("ladrilhos") e guarda no
-- Storage em <mesa>/<arquivo>/<n>. Para cada mapa na cena, o mestre grava em mapas_cena.abertos
-- quais pedaços a névoa deixa ver (lista de bits em base64; nulo = cena sem névoa = todos).
-- O jogador só consegue baixar os pedaços abertos; a imagem inteira de um mapa cortado fica só
-- com o mestre/admin (a não ser que ela também seja imagem de token, interior ou cinematográfico).
-- =====================================================================

alter table public.arquivos add column if not exists ladrilho int;
alter table public.arquivos add column if not exists largura int;
alter table public.arquivos add column if not exists altura int;
do $$ begin
  alter table public.arquivos add constraint arquivos_ladrilho_ok check (
    ladrilho is null or (ladrilho between 64 and 4096 and largura between 1 and 40000 and altura between 1 and 40000));
exception when duplicate_object then null; end $$;

alter table public.mapas_cena add column if not exists abertos text;
do $$ begin
  alter table public.mapas_cena add constraint mapas_cena_abertos_ok check (
    abertos is null or (length(abertos) <= 20000
      and abertos ~ '^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$'));
exception when duplicate_object then null; end $$;

-- imagem liberada inteira ao jogador: token, interior ou sequência tocando (NÃO conta o mapa da cena)
create or replace function public.arquivo_original_livre(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tokens t where (t.imagem_id = a or t.imagem_caido_id = a or a = any(t.alts)) and public.cena_visivel(t.cena_id) and (not t.oculto or public.pode_gerir(public.mesa_da_cena(t.cena_id))))
    or exists (select 1 from public.cenas c, jsonb_array_elements(c.interiores) e where e->>'i' = a::text and public.cena_visivel(c.id))
    or exists (select 1 from public.mesas m
               cross join lateral jsonb_array_elements(case when jsonb_typeof(m.cinema->'passos') = 'array' then m.cinema->'passos' else '[]'::jsonb end) e
               where e->>'img' = a::text and public.eh_membro(m.id));
$$;
revoke execute on function public.arquivo_original_livre(uuid) from public, anon;
grant execute on function public.arquivo_original_livre(uuid) to authenticated;

-- linha do arquivo visível ao jogador: o de cima ou mapa de cena visível (igual à etapa 27)
create or replace function public.arquivo_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.arquivo_original_livre(a)
    or exists (select 1 from public.mapas_cena mc where mc.arquivo_id = a and public.cena_visivel(mc.cena_id));
$$;
revoke execute on function public.arquivo_em_uso(uuid) from public, anon;
grant execute on function public.arquivo_em_uso(uuid) to authenticated;

-- bit i da lista (bit 0 = menos significativo do 1º byte); nulo = tudo aberto
create or replace function public.ladrilho_aberto(ab text, i int) returns boolean
language sql immutable set search_path = public as $$
  select case when ab is null then true
              when i < 0 or i >= octet_length(decode(ab, 'base64')) * 8 then false
              else get_bit(decode(ab, 'base64'), i) = 1 end;
$$;
revoke execute on function public.ladrilho_aberto(text, int) from public, anon;
grant execute on function public.ladrilho_aberto(text, int) to authenticated;

-- pedaço <mesa>/<arquivo>/<n>: mestre/admin lê e grava; jogador só lê pedaço aberto de mapa de cena visível
create or replace function public.ladrilho_pode(nome text, acao text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare p text[]; a public.arquivos; i int;
begin
  if nome is null or nome !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9]{1,5}$' then
    return false;
  end if;
  p := string_to_array(nome, '/');
  select * into a from public.arquivos where id = p[2]::uuid and mesa_id = p[1]::uuid and tipo = 'mapa';
  if not found then return false; end if;
  if public.pode_gerir(a.mesa_id) then return true; end if;
  if acao <> 'ler' or a.ladrilho is null then return false; end if;
  i := p[3]::int;
  return public.arquivo_original_livre(a.id)
      or exists (select 1 from public.mapas_cena mc
                 where mc.arquivo_id = a.id and public.cena_visivel(mc.cena_id)
                   and public.ladrilho_aberto(mc.abertos, i));
end $$;
revoke execute on function public.ladrilho_pode(text, text) from public, anon;
grant execute on function public.ladrilho_pode(text, text) to authenticated;

-- Storage: mapa cortado não sai inteiro para o jogador; pedaços pelas regras acima
drop policy if exists mesa_arquivos_ler on storage.objects;
create policy mesa_arquivos_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-arquivos'
         and (exists (select 1 from public.arquivos a where a.path = name
                      and (a.ladrilho is null or a.tipo <> 'mapa' or public.pode_gerir(a.mesa_id)
                           or public.arquivo_original_livre(a.id)))
              or public.ladrilho_pode(name, 'ler')));
drop policy if exists mesa_ladrilhos_enviar on storage.objects;
create policy mesa_ladrilhos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'mesa-arquivos' and public.ladrilho_pode(name, 'gravar'));
drop policy if exists mesa_ladrilhos_apagar on storage.objects;
create policy mesa_ladrilhos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'mesa-arquivos' and public.ladrilho_pode(name, 'gravar'));
