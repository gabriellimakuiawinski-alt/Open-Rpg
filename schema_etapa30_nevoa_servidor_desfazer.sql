-- =====================================================================
-- OPEN RPG — DESFAZER a etapa 30 (névoa no servidor). Re-executável.
-- Volta às regras da etapa 27: o jogador baixa o mapa inteiro da cena visível.
-- Os pedaços já enviados ficam no Storage (sem uso); a lista de pedaços abertos é apagada.
-- =====================================================================
drop policy if exists mesa_ladrilhos_enviar on storage.objects;
drop policy if exists mesa_ladrilhos_apagar on storage.objects;
drop policy if exists mesa_arquivos_ler on storage.objects;
create policy mesa_arquivos_ler on storage.objects for select to authenticated
  using (bucket_id = 'mesa-arquivos'
         and exists (select 1 from public.arquivos a where a.path = name));

create or replace function public.arquivo_em_uso(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tokens t where (t.imagem_id = a or t.imagem_caido_id = a or a = any(t.alts)) and public.cena_visivel(t.cena_id) and (not t.oculto or public.pode_gerir(public.mesa_da_cena(t.cena_id))))
    or exists (select 1 from public.mapas_cena mc where mc.arquivo_id = a and public.cena_visivel(mc.cena_id))
    or exists (select 1 from public.cenas c, jsonb_array_elements(c.interiores) e where e->>'i' = a::text and public.cena_visivel(c.id))
    or exists (select 1 from public.mesas m
               cross join lateral jsonb_array_elements(case when jsonb_typeof(m.cinema->'passos') = 'array' then m.cinema->'passos' else '[]'::jsonb end) e
               where e->>'img' = a::text and public.eh_membro(m.id));
$$;
revoke execute on function public.arquivo_em_uso(uuid) from public, anon;
grant execute on function public.arquivo_em_uso(uuid) to authenticated;

drop function if exists public.ladrilho_pode(text, text);
drop function if exists public.ladrilho_aberto(text, int);
drop function if exists public.arquivo_original_livre(uuid);

alter table public.mapas_cena drop constraint if exists mapas_cena_abertos_ok;
alter table public.mapas_cena drop column if exists abertos;
alter table public.arquivos drop constraint if exists arquivos_ladrilho_ok;
alter table public.arquivos drop column if exists ladrilho;
alter table public.arquivos drop column if exists largura;
alter table public.arquivos drop column if exists altura;
