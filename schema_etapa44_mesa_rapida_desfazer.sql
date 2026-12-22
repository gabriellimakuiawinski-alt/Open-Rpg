-- Desfaz a etapa 44 (volta às regras de leitura de antes). As cópias leves já enviadas ficam paradas no Storage.
drop policy if exists mesa_leve_ler on storage.objects;
drop policy if exists mesa_leve_enviar on storage.objects;
drop policy if exists mesa_leve_apagar on storage.objects;
drop policy if exists tokens_ver on public.tokens;
create policy tokens_ver on public.tokens for select to authenticated
  using (public.cena_visivel(cena_id) and (not oculto or public.pode_gerir(public.mesa_da_cena(cena_id))));
drop policy if exists mapas_ver on public.mapas_cena;
create policy mapas_ver on public.mapas_cena for select to authenticated using (public.cena_visivel(cena_id));
drop policy if exists arquivos_ver on public.arquivos;
create policy arquivos_ver on public.arquivos for select to authenticated
  using ((tipo = 'aud' and public.eh_mestre(mesa_id))
      or (tipo <> 'aud' and public.pode_gerir(mesa_id))
      or (criado_por = (select auth.uid()) and public.eh_membro(mesa_id))
      or (tipo <> 'aud' and public.arquivo_em_uso(id))
      or (tipo = 'aud' and efeito and public.eh_membro(mesa_id))
      or (tipo = 'aud' and public.musica_em_uso(id)));
drop function if exists public.arquivo_leve_pode(text, text);
drop function if exists public.arquivos_em_uso();
drop function if exists public.cenas_que_vejo();
drop function if exists public.cenas_que_gerencio();
drop function if exists public.mesas_que_gerencio();
alter table public.arquivos drop column if exists leve;
