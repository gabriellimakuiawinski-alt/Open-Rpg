-- Etapa 41: documentos encontrados, com posse exclusiva por jogador.
-- Requer etapa 40. Publicações existentes continuam com a audiência original.
begin;
alter table public.campanha_documentos_publicados
  add column if not exists estado text not null default 'legado',
  add column if not exists mesa_id uuid references public.mesas(id) on delete set null,
  add column if not exists portador_id uuid;
alter table public.campanha_documentos_publicados drop constraint if exists documentos_posse;
alter table public.campanha_documentos_publicados add constraint documentos_posse check (
  (estado='legado' and mesa_id is null and portador_id is null)
  or (estado='mesa' and portador_id is null and audiencia='todos')
  or (estado='inventario' and portador_id is not null and audiencia='todos')
);
create index if not exists documentos_mesa_estado on public.campanha_documentos_publicados(mesa_id,estado) where estado='mesa';
create index if not exists documentos_portador on public.campanha_documentos_publicados(campanha_id,portador_id) where estado='inventario';

-- A mesa precisa pertencer à campanha e o usuário precisa participar da mesa.
-- A política não expõe pastas nem rascunhos. Inventário é por conta/campanha, não por personagem.
drop policy if exists documentos_publicados_ver on public.campanha_documentos_publicados;
create policy documentos_publicados_ver on public.campanha_documentos_publicados for select to authenticated
using(public.c_mestre(campanha_id) or (
  public.c_membro(campanha_id) and (
    (estado='legado' and (audiencia='todos' or (select auth.uid())=any(destinatarios)))
    or (estado='mesa' and public.eh_membro(mesa_id) and exists (
      select 1 from public.mesas m where m.id=mesa_id and m.campanha_id=campanha_documentos_publicados.campanha_id))
    or (estado='inventario' and portador_id=(select auth.uid()))
  )
));
-- O gatilho abaixo impõe as transições e impede mudar quaisquer dados da imagem.
drop policy if exists documentos_jogador_posse on public.campanha_documentos_publicados;
create policy documentos_jogador_posse on public.campanha_documentos_publicados for update to authenticated
using(public.c_membro(campanha_id) and (
  (estado='mesa' and public.eh_membro(mesa_id) and exists (
    select 1 from public.mesas m where m.id=mesa_id and m.campanha_id=campanha_documentos_publicados.campanha_id))
  or (estado='inventario' and portador_id=(select auth.uid()))
))
with check(public.c_membro(campanha_id) and (
  (estado='inventario' and portador_id=(select auth.uid()))
  or (estado='mesa' and public.eh_membro(mesa_id) and exists (
    select 1 from public.mesas m where m.id=mesa_id and m.campanha_id=campanha_documentos_publicados.campanha_id))
));

create or replace function public.documentos_publicacao_trava() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.campanha_id<>old.campanha_id or new.arquivo_id<>old.arquivo_id then
      raise exception 'Não se pode mover uma publicação entre campanhas ou trocar sua identidade.';
    end if;
    -- Jogadores só podem recolher, passar ou devolver uma pista. Não podem alterar título/imagem
    -- nem trocar mesa, audiência ou identidade por meio de uma chamada direta à API.
    if auth.uid() is not null and not public.c_mestre(old.campanha_id) then
      if (to_jsonb(new)-array['estado','portador_id']) is distinct from (to_jsonb(old)-array['estado','portador_id']) then
        raise exception 'Jogadores só podem modificar a posse do documento.';
      end if;
      if old.estado='mesa' then
        if new.estado<>'inventario' or new.portador_id is distinct from auth.uid() then
          raise exception 'Só é possível recolher o documento para si.';
        end if;
      elsif old.estado='inventario' and old.portador_id=auth.uid() then
        if not ((new.estado='inventario' and new.portador_id is not null and public.c_usuario(old.campanha_id,new.portador_id))
          or (new.estado='mesa' and new.portador_id is null and public.eh_membro(old.mesa_id))) then
          raise exception 'Só é possível passar a pista a um membro ou devolvê-la à mesa original.';
        end if;
      else
        raise exception 'Documento não está disponível para este jogador.';
      end if;
    end if;
  end if;

  if new.estado='legado' then
    if new.audiencia='todos' then new.destinatarios:='{}';
    else
      new.destinatarios:=array(select distinct u from unnest(new.destinatarios) u where u is not null);
      if exists(select 1 from unnest(new.destinatarios) u where not public.c_usuario(new.campanha_id,u)) then
        raise exception 'Escolha somente jogadores da campanha.';
      end if;
    end if;
  else
    if new.audiencia<>'todos' or cardinality(new.destinatarios)<>0 then raise exception 'Audiência inválida para uma pista física.'; end if;
    if new.mesa_id is not null and not exists(select 1 from public.mesas m where m.id=new.mesa_id and m.campanha_id=new.campanha_id) then
      -- Um portador pode continuar lendo/passando uma pista mesmo que não esteja mais na mesa de origem.
      if tg_op='INSERT' or new.mesa_id is distinct from old.mesa_id then
        raise exception 'Escolha uma mesa desta campanha.';
      end if;
    end if;
    if new.estado='inventario' and not public.c_usuario(new.campanha_id,new.portador_id) then
      -- Não bloquear a exclusão da mesa se um portador já saiu da campanha.
      if tg_op='INSERT' or new.portador_id is distinct from old.portador_id then raise exception 'Escolha um jogador desta campanha.'; end if;
    end if;
    if new.estado='mesa' and new.mesa_id is null then
      if tg_op='INSERT' or old.mesa_id is null or old.estado<>'mesa' then raise exception 'Selecione a mesa da pista.'; end if;
    end if;
  end if;
  new.publicado_em:=now(); return new;
end $$;
revoke all on function public.documentos_publicacao_trava() from public, anon, authenticated;

-- Operações atômicas: a condição é reavaliada após o bloqueio da linha.
-- SECURITY INVOKER: continuam sujeitas ao RLS e ao gatilho de transição.
create or replace function public.documentos_pegar(p_campanha uuid,p_mesa uuid,p_arquivo text) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or not public.c_membro(p_campanha) or not public.eh_membro(p_mesa) then raise exception 'Sem acesso a esta mesa.'; end if;
  update public.campanha_documentos_publicados set estado='inventario',portador_id=auth.uid()
    where campanha_id=p_campanha and arquivo_id=p_arquivo and mesa_id=p_mesa and estado='mesa';
  if not found then raise exception 'Outro jogador já recolheu esta pista ou ela não está na mesa.'; end if;
end $$;
-- A transferência altera a visibilidade da linha: a política SELECT deixa de
-- permitir que o antigo portador a leia. Uma função interna restrita permite
-- apenas esta transição, verificando identidade, campanha e posse na própria
-- instrução UPDATE. A API pública permanece SECURITY INVOKER.
create schema if not exists openrpg_documentos_privado;
revoke all on schema openrpg_documentos_privado from public,anon,authenticated;
grant usage on schema openrpg_documentos_privado to authenticated;
create or replace function openrpg_documentos_privado.passar(p_campanha uuid,p_arquivo text,p_destino uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or p_destino is null or p_destino=auth.uid() or not public.c_membro(p_campanha) or not public.c_usuario(p_campanha,p_destino) then raise exception 'Escolha outro jogador desta campanha.'; end if;
  update public.campanha_documentos_publicados set portador_id=p_destino
    where campanha_id=p_campanha and arquivo_id=p_arquivo and estado='inventario' and portador_id=auth.uid();
  if not found then raise exception 'O documento não está no seu inventário.'; end if;
end $$;
revoke all on function openrpg_documentos_privado.passar(uuid,text,uuid) from public,anon,authenticated;
grant execute on function openrpg_documentos_privado.passar(uuid,text,uuid) to authenticated;
create or replace function public.documentos_passar(p_campanha uuid,p_arquivo text,p_destino uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
  perform openrpg_documentos_privado.passar(p_campanha,p_arquivo,p_destino);
end $$;
create or replace function public.documentos_devolver(p_campanha uuid,p_arquivo text) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or not public.c_membro(p_campanha) then raise exception 'Sem acesso à campanha.'; end if;
  update public.campanha_documentos_publicados set estado='mesa',portador_id=null
    where campanha_id=p_campanha and arquivo_id=p_arquivo and estado='inventario' and portador_id=auth.uid() and public.eh_membro(mesa_id);
  if not found then raise exception 'A mesa de origem não está disponível ou a pista não está com você.'; end if;
end $$;
create or replace function public.documentos_mover_pasta(p_campanha uuid,p_arquivo text,p_pasta text) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if not public.c_mestre(p_campanha) then raise exception 'Somente o mestre pode organizar pastas.'; end if;
  if p_pasta is null or length(btrim(p_pasta))>80 then raise exception 'Nome de pasta inválido.'; end if;
  update public.campanha_documentos_rascunhos set dados=jsonb_set(dados,'{folder}',to_jsonb(btrim(p_pasta)),true)
    where campanha_id=p_campanha and tipo='doc' and arquivo_id=p_arquivo;
  if not found then raise exception 'Rascunho não encontrado.'; end if;
end $$;
revoke all on function public.documentos_pegar(uuid,uuid,text),public.documentos_passar(uuid,text,uuid),public.documentos_devolver(uuid,text),public.documentos_mover_pasta(uuid,text,text) from public,anon,authenticated;
grant execute on function public.documentos_pegar(uuid,uuid,text),public.documentos_passar(uuid,text,uuid),public.documentos_devolver(uuid,text),public.documentos_mover_pasta(uuid,text,text) to authenticated;
-- Uma pista fixada no quadro é uma cópia pública independente, na resolução original.
-- Os papéis/fotos comuns conservam o limite anterior de 900 kB.
alter table public.quadro_itens add column if not exists documento_arquivo_id text;
alter table public.quadro_itens drop constraint if exists quadro_itens_tamanho;
alter table public.quadro_itens add constraint quadro_itens_tamanho check (
  coalesce(length(imagem),0) <= case when documento_arquivo_id is null then 900000 else 4194304 end
  and length(texto)<=20000
  and (documento_arquivo_id is null or (tipo='foto' and imagem is not null and not privada and not so_mestre))
);
create unique index if not exists quadro_documento_unico on public.quadro_itens(campanha_id,documento_arquivo_id) where documento_arquivo_id is not null;

create or replace function public.quadro_documento_trava() returns trigger
language plpgsql security invoker set search_path='' as $$
declare fonte text;
begin
  if tg_op='UPDATE' then
    if new.documento_arquivo_id is distinct from old.documento_arquivo_id then raise exception 'A origem de uma pista fixada não pode mudar.'; end if;
    if old.documento_arquivo_id is not null and (new.imagem is distinct from old.imagem or new.tipo<>old.tipo or new.privada or new.so_mestre) then
      raise exception 'A imagem fixada é uma cópia pública; remova o papel para retirar do quadro.';
    end if;
  elsif new.documento_arquivo_id is not null then
    select p.imagem into fonte from public.campanha_documentos_publicados p
    where p.campanha_id=new.campanha_id and p.arquivo_id=new.documento_arquivo_id
      and p.estado='inventario' and p.portador_id=auth.uid() for share;
    if not found then raise exception 'Só é possível fixar uma pista do seu próprio inventário.'; end if;
    new.imagem:=fonte; new.tipo:='foto'; new.privada:=false; new.so_mestre:=false; new.visivel_para:='{}';
  end if;
  return new;
end $$;
revoke all on function public.quadro_documento_trava() from public,anon,authenticated;
drop trigger if exists zz_documento_quadro_trava on public.quadro_itens;
create trigger zz_documento_quadro_trava before insert or update on public.quadro_itens for each row execute function public.quadro_documento_trava();

create or replace function public.documentos_fixar_quadro(p_campanha uuid,p_arquivo text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare fonte public.campanha_documentos_publicados%rowtype; novo uuid; px numeric; py numeric;
begin
  if auth.uid() is null or not public.c_membro(p_campanha) then raise exception 'Sem acesso à campanha.'; end if;
  select * into fonte from public.campanha_documentos_publicados
    where campanha_id=p_campanha and arquivo_id=p_arquivo and estado='inventario' and portador_id=auth.uid() for share;
  if not found then raise exception 'O documento não está no seu inventário.'; end if;
  select 40+i*190,40+j*170 into px,py from generate_series(0,11) i cross join generate_series(0,8) j
    where not exists(select 1 from public.quadro_itens q where q.campanha_id=p_campanha and abs(q.x-(40+i*190))<155 and abs(q.y-(40+j*170))<145)
    order by j,i limit 1;
  insert into public.quadro_itens(campanha_id,autor,tipo,titulo,imagem,cor,x,y,so_mestre,privada,documento_arquivo_id)
  values(p_campanha,auth.uid(),'foto',case when octet_length(fonte.titulo)<=300 then fonte.titulo else left(fonte.titulo,75) end,fonte.imagem,'papel',coalesce(px,40),coalesce(py,40),false,false,p_arquivo)
  on conflict(campanha_id,documento_arquivo_id) where documento_arquivo_id is not null do nothing returning id into novo;
  if novo is null then select id into novo from public.quadro_itens where campanha_id=p_campanha and documento_arquivo_id=p_arquivo; end if;
  return novo;
end $$;
revoke all on function public.documentos_fixar_quadro(uuid,text) from public,anon,authenticated;
grant execute on function public.documentos_fixar_quadro(uuid,text) to authenticated;
commit;
