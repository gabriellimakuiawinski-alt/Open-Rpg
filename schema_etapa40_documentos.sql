-- Etapa 40: Arquivo da campanha. Rascunhos editáveis e modelos são privados do mestre.
-- Publicações guardam SOMENTE uma imagem congelada, sem o JSON editável.
-- Requer etapas 3 (campanhas) e 22 (limites). Re-executável.
begin;
create table if not exists public.campanha_documentos_rascunhos (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  tipo text not null check (tipo in ('doc','template')),
  arquivo_id text not null check (arquivo_id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and dados ? 'id' and dados->>'id' = arquivo_id),
  atualizado_em timestamptz not null default now(),
  primary key(campanha_id,tipo,arquivo_id)
);
create table if not exists public.campanha_documentos_publicados (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  arquivo_id text not null check (arquivo_id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  titulo text not null check (length(btrim(titulo)) between 1 and 160),
  categoria text not null default '',
  imagem text not null check (imagem ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$'),
  audiencia text not null default 'selecionados' check (audiencia in ('todos','selecionados')),
  destinatarios uuid[] not null default '{}',
  publicado_em timestamptz not null default now(),
  primary key(campanha_id,arquivo_id),
  constraint documentos_destino check (cardinality(destinatarios)<=50 and
     ((audiencia='todos' and cardinality(destinatarios)=0) or (audiencia='selecionados' and cardinality(destinatarios)>0)))
);
create index if not exists documentos_publicados_camp_data on public.campanha_documentos_publicados(campanha_id,publicado_em desc);

alter table public.campanha_documentos_rascunhos enable row level security;
alter table public.campanha_documentos_publicados enable row level security;
revoke all on public.campanha_documentos_rascunhos,public.campanha_documentos_publicados from public, anon, authenticated;
grant select,insert,update,delete on public.campanha_documentos_rascunhos,public.campanha_documentos_publicados to authenticated;
drop policy if exists documentos_rascunhos_mestre on public.campanha_documentos_rascunhos;
create policy documentos_rascunhos_mestre on public.campanha_documentos_rascunhos for all to authenticated
  using(public.c_mestre(campanha_id)) with check(public.c_mestre(campanha_id));

drop policy if exists documentos_publicados_ver on public.campanha_documentos_publicados;
create policy documentos_publicados_ver on public.campanha_documentos_publicados for select to authenticated
  using(public.c_mestre(campanha_id) or (public.c_membro(campanha_id) and (audiencia='todos' or (select auth.uid())=any(destinatarios))));
drop policy if exists documentos_publicados_criar on public.campanha_documentos_publicados;
create policy documentos_publicados_criar on public.campanha_documentos_publicados for insert to authenticated with check(public.c_mestre(campanha_id));
drop policy if exists documentos_publicados_editar on public.campanha_documentos_publicados;
create policy documentos_publicados_editar on public.campanha_documentos_publicados for update to authenticated
  using(public.c_mestre(campanha_id)) with check(public.c_mestre(campanha_id));
drop policy if exists documentos_publicados_apagar on public.campanha_documentos_publicados;
create policy documentos_publicados_apagar on public.campanha_documentos_publicados for delete to authenticated using(public.c_mestre(campanha_id));

create or replace function public.documentos_rascunho_trava() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.campanha_id<>old.campanha_id or new.arquivo_id<>old.arquivo_id or new.tipo<>old.tipo then
      raise exception 'Não se pode mover um rascunho entre campanhas ou trocar sua identidade.';
    end if;
  end if;
  new.atualizado_em:=now(); return new;
end $$;
create or replace function public.documentos_publicacao_trava() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.campanha_id<>old.campanha_id or new.arquivo_id<>old.arquivo_id then
      raise exception 'Não se pode mover uma publicação entre campanhas ou trocar sua identidade.';
    end if;
  end if;
  if new.audiencia='todos' then new.destinatarios:='{}';
  else
    new.destinatarios:=array(select distinct u from unnest(new.destinatarios) u where u is not null);
    if exists(select 1 from unnest(new.destinatarios) u where not public.c_usuario(new.campanha_id,u)) then
      raise exception 'Escolha somente jogadores da campanha.';
    end if;
  end if;
  new.publicado_em:=now(); return new;
end $$;
revoke all on function public.documentos_rascunho_trava(), public.documentos_publicacao_trava() from public, anon, authenticated;
drop trigger if exists documentos_trava on public.campanha_documentos_rascunhos;
create trigger documentos_trava before insert or update on public.campanha_documentos_rascunhos for each row execute function public.documentos_rascunho_trava();
drop trigger if exists documentos_trava on public.campanha_documentos_publicados;
create trigger documentos_trava before insert or update on public.campanha_documentos_publicados for each row execute function public.documentos_publicacao_trava();

drop trigger if exists limite_tamanho on public.campanha_documentos_rascunhos;
create trigger limite_tamanho before insert or update on public.campanha_documentos_rascunhos for each row execute function public.limite_tamanho('dados','12582912','arquivo_id','100');
drop trigger if exists limite_ritmo on public.campanha_documentos_rascunhos;
create trigger limite_ritmo before insert or update or delete on public.campanha_documentos_rascunhos for each row execute function public.limite_ritmo('300');
drop trigger if exists limite_tamanho on public.campanha_documentos_publicados;
create trigger limite_tamanho before insert or update on public.campanha_documentos_publicados for each row execute function public.limite_tamanho('imagem','4194304','titulo','640','categoria','160');
drop trigger if exists limite_ritmo on public.campanha_documentos_publicados;
create trigger limite_ritmo before insert or update or delete on public.campanha_documentos_publicados for each row execute function public.limite_ritmo('90');
commit;
