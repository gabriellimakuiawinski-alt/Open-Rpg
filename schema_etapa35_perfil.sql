-- Etapa 35 (11/12/2026): perfil — foto da conta e apelido por campanha (base das chamadas de voz).
-- Rodar depois da etapa 34. Re-executável. Desfazer: schema_etapa35_perfil_desfazer.sql

-- foto da conta: caminho no bucket "avatares" (<id da conta>/<nome>.webp)
alter table public.profiles add column if not exists foto text;
-- apelido por campanha (como o apelido por servidor no Discord); vazio = usa o nome da conta
alter table public.campanha_membros add column if not exists apelido text;

-- a foto só pode apontar para a pasta da própria conta
create or replace function public.perfil_travas() returns trigger language plpgsql set search_path = '' as $$
begin
  new.nome := left(btrim(coalesce(new.nome, '')), 40);
  if new.foto is not null then
    new.foto := btrim(new.foto);
    if new.foto = '' then new.foto := null;
    elsif new.foto !~ ('^' || new.id::text || '/[A-Za-z0-9_.-]{1,80}$') then
      raise exception using errcode = '22023', message = 'Não salvei: foto inválida.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.perfil_travas() from public, anon, authenticated;
drop trigger if exists perfil_travas on public.profiles;
create trigger perfil_travas before insert or update on public.profiles
  for each row execute function public.perfil_travas();

drop trigger if exists limite_tamanho on public.profiles;
create trigger limite_tamanho before insert or update on public.profiles
  for each row execute function public.limite_tamanho('nome', '300', 'foto', '200');
drop trigger if exists limite_ritmo on public.profiles;
create trigger limite_ritmo before insert or update or delete on public.profiles
  for each row execute function public.limite_ritmo('60');

-- apelido: cada um muda só o seu, por esta função (a política de update da tabela é só do mestre, para o papel)
create or replace function public.definir_apelido(p_campanha uuid, p_apelido text) returns text
language plpgsql security definer set search_path = '' as $$
declare a text := nullif(left(regexp_replace(btrim(coalesce(p_apelido, '')), '\s+', ' ', 'g'), 32), '');
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  update public.campanha_membros set apelido = a
   where campanha_id = p_campanha and user_id = auth.uid();
  if not found then raise exception using errcode = '42501', message = 'Você não está nesta campanha.'; end if;
  return a;
end $$;
revoke all on function public.definir_apelido(uuid, text) from public, anon;
grant execute on function public.definir_apelido(uuid, text) to authenticated;

-- ninguém muda o apelido dos outros pela tabela (nem o mestre, que só muda o papel)
create or replace function public.apelido_trava() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.apelido is distinct from old.apelido and old.user_id is distinct from auth.uid() then
    new.apelido := old.apelido;
  end if;
  new.apelido := nullif(left(btrim(coalesce(new.apelido, '')), 32), '');
  return new;
end $$;
revoke all on function public.apelido_trava() from public, anon, authenticated;
drop trigger if exists apelido_trava on public.campanha_membros;
create trigger apelido_trava before update on public.campanha_membros
  for each row execute function public.apelido_trava();

-- bucket público de fotos (leitura pelo link; gravação só na própria pasta), até 300 KB, só imagem
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 307200, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatares_ver on storage.objects;
create policy avatares_ver on storage.objects for select to authenticated
  using (bucket_id = 'avatares' and split_part(name, '/', 1) = (select auth.uid())::text);
drop policy if exists avatares_enviar on storage.objects;
create policy avatares_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'avatares' and split_part(name, '/', 1) = (select auth.uid())::text);
drop policy if exists avatares_apagar on storage.objects;
create policy avatares_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'avatares' and split_part(name, '/', 1) = (select auth.uid())::text);
